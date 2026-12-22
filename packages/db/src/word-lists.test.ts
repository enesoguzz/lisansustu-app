import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { WORD_LISTS } from "@lisansustu/core/word-lists";

const DIR = new URL("../../../data/kelimeler/", import.meta.url);

/** Dosyadaki kelime satırlarının sayısı (başlıklar ve boş satırlar dışında). */
const rows = (f: string) =>
  readFileSync(new URL(f, DIR), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.split(/[=\t]/)[0].trim());

it("sitedeki kelime listeleri data/kelimeler ile aynıdır (değilse: pnpm kelimeler)", () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".txt"));
  expect(Object.fromEntries(WORD_LISTS.map((l) => [l.id, l.words.map((w) => w.term)]))).toEqual(
    Object.fromEntries(files.map((f) => [f.slice(0, -4), rows(f)])),
  );
});
