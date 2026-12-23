"use client";

import { useSyncExternalStore } from "react";
import { answerWord, readProgress, type ListProgress } from "@lisansustu/core";

/**
 * Kelime ilerlemesi yalnızca bu tarayıcıda saklanır; çalışmak için üyelik gerekmez.
 * Depolama kapalıysa (gizli pencere gibi) sayfa açık kaldıkça bellekte tutulur.
 */
const KEY = "calisma-ilerleme";

interface Snapshot {
  lists: Record<string, ListProgress>;
  /** Okunduğu an: tekrar zamanı gelen kelimeler buna göre sayılır. */
  now: number;
}

let snapshot: Snapshot | null = null;
const listeners = new Set<() => void>();

function read(): Snapshot {
  let lists: Snapshot["lists"] = {};
  try {
    lists = readProgress(JSON.parse(window.localStorage.getItem(KEY) ?? "{}"));
  } catch {}
  return { lists, now: Date.now() };
}

function getSnapshot(): Snapshot {
  snapshot ??= read();
  return snapshot;
}

function emit() {
  listeners.forEach((l) => l());
}

function onStorage(e: StorageEvent) {
  if (e.key !== KEY && e.key !== null) return;
  snapshot = read();
  emit();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Sunucuda ve ilk çizimde null. */
export function useStudyProgress(): Snapshot | null {
  return useSyncExternalStore<Snapshot | null>(subscribe, getSnapshot, () => null);
}

export function listProgress(listId: string): ListProgress {
  return getSnapshot().lists[listId] ?? {};
}

export function recordAnswer(listId: string, wordId: string, correct: boolean) {
  const { lists } = getSnapshot();
  const now = Date.now();
  snapshot = { lists: { ...lists, [listId]: answerWord(lists[listId] ?? {}, wordId, correct, now) }, now };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(snapshot.lists));
  } catch {}
  emit();
}

export function resetList(listId: string) {
  const lists = { ...getSnapshot().lists };
  delete lists[listId];
  snapshot = { lists, now: Date.now() };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lists));
  } catch {}
  emit();
}
