"use client";

import { useSyncExternalStore } from "react";
import { findExam, type ExamId, type ExamInfo } from "./exams";

/** Çalışılan sınav yalnızca bu tarayıcıda saklanır; depolama kapalıysa sayfa açık kaldıkça bellekte tutulur. */
const KEY = "calisma-sinavi";

let current: string | null | undefined;
const listeners = new Set<() => void>();

function getSnapshot(): string | null {
  if (current === undefined) {
    current = null;
    try {
      current = window.localStorage.getItem(KEY);
    } catch {}
  }
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Son seçilen sınav; seçim yoksa, sunucuda ve ilk çizimde undefined. */
export function useChosenExam(): ExamInfo | undefined {
  return findExam(useSyncExternalStore(subscribe, getSnapshot, () => null));
}

export function chooseExam(id: ExamId) {
  if (getSnapshot() === id) return;
  current = id;
  try {
    window.localStorage.setItem(KEY, id);
  } catch {}
  listeners.forEach((l) => l());
}
