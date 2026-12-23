/** Kelime listesinden soru üretimi: çoktan seçmeli, boşluk doldurma ve eşleştirme. */
import { shuffle, type Rng } from "./random";
import type { Word } from "./word-list";

/** Şık sayısı: ALES ve YDS'deki gibi beş. */
export const CHOICE_COUNT = 5;

export type QuizKind = "anlam" | "kelime" | "bosluk";

export interface QuizQuestion {
  kind: QuizKind;
  word: Word;
  choices: string[];
  answer: number;
}

export const meaningText = (w: Word) => w.meanings.join(", ");

const isVerb = (w: Word) => w.meanings.some((m) => /m[ae]k$/.test(m) && !m.startsWith("-"));

/** İki kelimenin ortak bir anlamı var mı? (adequate ve sufficient: "yeterli") Aynı soruda ikisi de doğru olurdu. */
export function sharesMeaning(a: Word, b: Word): boolean {
  const norm = (m: string) => m.replace(/\s*\([^)]*\)/g, "").toLocaleLowerCase("tr");
  const set = new Set(a.meanings.map(norm));
  return b.meanings.some((m) => set.has(norm(m)));
}

/** Şıklar için yanlış kelimeler: anlamı çakışmayanlar arasından, önce aynı türde (fiil / fiil değil) olanlar. */
function distractors(word: Word, pool: readonly Word[], rng: Rng): Word[] {
  const verb = isVerb(word);
  const out: Word[] = [];
  const candidates = shuffle(rng, pool).sort((a, b) => Number(isVerb(a) !== verb) - Number(isVerb(b) !== verb));
  for (const c of candidates) {
    if (out.length === CHOICE_COUNT - 1) break;
    if (c.id !== word.id && !sharesMeaning(word, c)) out.push(c);
  }
  return out;
}

export function makeQuestion(word: Word, pool: readonly Word[], kind: QuizKind, rng: Rng): QuizQuestion {
  const options = shuffle(rng, [word, ...distractors(word, pool, rng)]);
  return {
    kind,
    word,
    choices: options.map((w) => (kind === "anlam" ? meaningText(w) : w.term)),
    answer: options.indexOf(word),
  };
}

/** Karışık test: yarısı kelimeden anlama, yarısı anlamdan kelimeye. */
export function makeMixedQuiz(words: readonly Word[], pool: readonly Word[], rng: Rng): QuizQuestion[] {
  return words.map((w, i) => makeQuestion(w, pool, i % 2 ? "kelime" : "anlam", rng));
}

/** Eşleştirme turu için, anlamları birbiriyle çakışmayan kelimeler. */
export function matchingSet(ordered: readonly Word[], count: number): Word[] {
  const out: Word[] = [];
  for (const w of ordered) {
    if (out.length === count) break;
    if (!out.some((o) => sharesMeaning(o, w))) out.push(w);
  }
  return out;
}
