/**
 * Kelime listesi dosyalarının (data/kelimeler/*.txt) okunması.
 *
 * Baştaki "# ad: …" satırları listeyi tanıtır. Sonraki her satır bir kelimedir:
 *
 *   abandon = terk etmek, vazgeçmek | The crew had to *abandon* the ship.
 *
 * Kelime ile anlam "=" ya da sekmeyle ayrılır. "|" ve örnek cümle isteğe bağlıdır; cümlede kelime yıldız
 * içinde aynen geçerse boşluk doldurma sorusu olur.
 */
import { slugify, squish } from "../text";

export const STUDY_EXAMS = ["ALES", "YDS"] as const;
export type StudyExam = (typeof STUDY_EXAMS)[number];

export interface Word {
  /** İlerleme bu adla saklanır; anlam ya da örnek düzeltilse de değişmez. */
  id: string;
  term: string;
  meanings: string[];
  /** Örnek cümlenin kelimeden önceki ve sonraki kısmı. */
  example?: { before: string; after: string };
}

export interface WordList {
  id: string;
  name: string;
  exam: StudyExam;
  description: string;
  /** Gerçek listeler gelene kadar kullanılan örnek liste. */
  sample: boolean;
  words: Word[];
}

export type WordListSummary = Omit<WordList, "words"> & { wordCount: number };

const HEADERS: Record<string, "name" | "exam" | "description" | "sample"> = {
  ad: "name",
  sinav: "exam",
  aciklama: "description",
  ornek: "sample",
};

/** Dosyayı okur. Hatalar satır numarasıyla döner; hata varsa liste kullanılmamalıdır. */
export function parseWordList(id: string, text: string): { list: WordList; errors: string[] } {
  const errors: string[] = [];
  const head: Partial<Record<"name" | "exam" | "description" | "sample", string>> = {};
  const words: Word[] = [];
  const seen = new Map<string, number>();

  text
    .replace(/^\uFEFF/, "")
    .normalize("NFC")
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const no = i + 1;
      if (!raw.trim()) return;
      if (raw.startsWith("#")) {
        const m = /^#\s*([^:]+):\s*(.+)$/.exec(raw);
        const key = m && HEADERS[slugify(m[1])];
        if (m && key) head[key] = squish(m[2]);
        return;
      }
      const bar = raw.indexOf("|");
      const entry = bar < 0 ? raw : raw.slice(0, bar);
      const sentence = bar < 0 ? "" : squish(raw.slice(bar + 1));
      const sep = entry.search(/[=\t]/);
      const term = squish(sep < 0 ? entry : entry.slice(0, sep));
      const meanings = sep < 0 ? [] : splitMeanings(entry.slice(sep + 1));
      if (!term || meanings.length === 0) {
        errors.push(`${no}. satır: "kelime = anlam" biçiminde değil.`);
        return;
      }
      const wordId = term.toLocaleLowerCase("tr");
      const first = seen.get(wordId);
      if (first) {
        errors.push(`${no}. satır: "${term}" ${first}. satırda da var.`);
        return;
      }
      seen.set(wordId, no);
      const word: Word = { id: wordId, term, meanings };
      if (sentence) {
        const parts = sentence.split("*");
        if (parts.length === 3 && parts[1].toLowerCase() === term.toLowerCase()) word.example = { before: parts[0], after: parts[2] };
        else errors.push(`${no}. satır: örnek cümlede kelime *${term}* biçiminde geçmeli.`);
      }
      words.push(word);
    });

  const exam = STUDY_EXAMS.find((e) => e === head.exam?.toUpperCase());
  if (!head.name) errors.push('Başta "# ad: …" satırı yok.');
  if (!exam) errors.push('"# sınav:" ALES ya da YDS olmalı.');
  if (words.length < 5) errors.push("Listede en az 5 kelime olmalı.");
  return {
    list: {
      id,
      name: head.name ?? id,
      exam: exam ?? "YDS",
      description: head.description ?? "",
      sample: slugify(head.sample ?? "") === "evet",
      words,
    },
    errors,
  };
}

/** Anlamları virgülden ayırır; parantez içindeki virgül ayırmaz. */
function splitMeanings(input: string): string[] {
  return input
    .split(/[,;](?![^(]*\))/)
    .map(squish)
    .filter(Boolean);
}

export function summarize({ words, ...rest }: WordList): WordListSummary {
  return { ...rest, wordCount: words.length };
}
