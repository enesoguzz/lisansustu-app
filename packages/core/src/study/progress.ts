/**
 * Kelime ilerlemesi. Doğru bilinen kelime bir üst basamağa çıkar ve daha seyrek sorulur; yanlışta başa döner.
 */
import { shuffle, type Rng } from "./random";
import type { Word } from "./word-list";

/** Basamağa göre kaç gün sonra yeniden sorulur. Son basamaktaki kelime öğrenilmiş sayılır. */
export const REVIEW_DAYS = [0, 1, 3, 10] as const;
export const LEARNED_BOX = REVIEW_DAYS.length - 1;

export interface WordProgress {
  box: number;
  /** Son cevabın zamanı (ms). */
  at: number;
}
/** Kelime kimliği → ilerleme. Hiç sorulmamış kelime yer almaz. */
export type ListProgress = Record<string, WordProgress>;

const DAY = 86_400_000;

export function isDue(p: WordProgress, now: number): boolean {
  return now - p.at >= REVIEW_DAYS[p.box] * DAY;
}

export function answerWord(progress: ListProgress, wordId: string, correct: boolean, now: number): ListProgress {
  const prev = progress[wordId];
  // Aynı gün art arda bilinen kelime basamak atlamaz: öğrenildi sayılması için araya zaman girmeli.
  const box = !correct ? 0 : !prev ? 1 : isDue(prev, now) ? Math.min(prev.box + 1, LEARNED_BOX) : prev.box;
  const at = correct && prev && !isDue(prev, now) ? prev.at : now;
  return { ...progress, [wordId]: { box, at } };
}

export interface ProgressStats {
  total: number;
  learned: number;
  learning: number;
  /** Tekrar zamanı gelmiş kelimeler. */
  due: number;
}

export function progressStats(wordIds: readonly string[], progress: ListProgress, now: number): ProgressStats {
  const stats = { total: wordIds.length, learned: 0, learning: 0, due: 0 };
  for (const id of wordIds) {
    const p = progress[id];
    if (!p) continue;
    if (p.box >= LEARNED_BOX) stats.learned++;
    else stats.learning++;
    if (isDue(p, now)) stats.due++;
  }
  return stats;
}

/** Çalışılacak kelimeleri seçer: önce tekrar zamanı gelenler, sonra yeniler, en son yakında sorulmuş olanlar. */
export function pickWords(words: readonly Word[], progress: ListProgress, count: number, now: number, rng: Rng): Word[] {
  const rank = (w: Word) => {
    const p = progress[w.id];
    return !p ? 1 : isDue(p, now) ? 0 : 2;
  };
  const chosen = shuffle(rng, words)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, count);
  return shuffle(rng, chosen);
}

/** Saklanmış ilerlemeyi okur; bozuk kayıtlar atlanır. */
export function readProgress(value: unknown): Record<string, ListProgress> {
  const out: Record<string, ListProgress> = {};
  if (!isRecord(value)) return out;
  for (const [listId, words] of Object.entries(value)) {
    if (!isRecord(words)) continue;
    const list: ListProgress = {};
    for (const [id, p] of Object.entries(words)) {
      if (!isRecord(p) || typeof p.at !== "number" || !Number.isInteger(p.box)) continue;
      const box = p.box as number;
      if (box >= 0 && box <= LEARNED_BOX) list[id] = { box, at: p.at };
    }
    out[listId] = list;
  }
  return out;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
