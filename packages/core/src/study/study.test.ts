import { describe, expect, it } from "vitest";
import {
  answerWord,
  LEARNED_BOX,
  makeMixedQuiz,
  makeNumericQuestion,
  makeNumericQuiz,
  makeQuestion,
  matchingSet,
  NUMERIC_TOPICS,
  parseWordList,
  pickWords,
  progressStats,
  readProgress,
  sharesMeaning,
  copula,
  type ListProgress,
  type NumericTopic,
  type Rng,
} from "./index";
import { WORD_LIST_FILES } from "./lists.generated";
import { WORD_LISTS } from "./lists";

const DAY = 86_400_000;

function seeded(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe("kelime listesi dosyası", () => {
  const head = "# ad: Deneme\n# sınav: yds\n";
  const five = "a = 1\nb = 2\nc = 3\nd = 4\ne = 5\n";

  it("eşittir ve sekme ile ayrılmış satırları okur", () => {
    const { list, errors } = parseWordList("x", `${head}abandon = terk etmek, vazgeçmek | They *abandon* it.\nas soon as\t-er -mez\n${five}`);
    expect(errors).toEqual([]);
    expect(list.exam).toBe("YDS");
    expect(list.words[0]).toEqual({ id: "abandon", term: "abandon", meanings: ["terk etmek", "vazgeçmek"], example: { before: "They ", after: " it." } });
    expect(list.words[1].meanings).toEqual(["-er -mez"]);
  });

  it("hataları satır numarasıyla söyler", () => {
    const { errors } = parseWordList("x", `${head}${five}anlamsız\nA = 9\nwalk = yürümek | He walks.`);
    expect(errors).toHaveLength(3);
    expect(errors[0]).toMatch(/^8\. satır/);
    expect(errors[1]).toMatch(/3\. satırda da var/);
    expect(errors[2]).toMatch(/\*walk\*/);
  });

  it("başlık eksikse kabul etmez", () => {
    expect(parseWordList("x", five).errors).toHaveLength(2);
  });
});

describe("sitedeki listeler", () => {
  it.each(Object.entries(WORD_LIST_FILES))("%s hatasızdır", (id, text) => {
    expect(parseWordList(id, text).errors).toEqual([]);
  });

  it("her kelimeden beş farklı şıklı, tek doğrulu soru çıkar", () => {
    const rng = seeded(1);
    for (const list of WORD_LISTS) {
      for (const word of list.words) {
        for (const kind of ["anlam", "kelime"] as const) {
          const q = makeQuestion(word, list.words, kind, rng);
          expect(new Set(q.choices).size, `${list.id}: ${word.term}`).toBe(5);
          expect(q.choices[q.answer]).toBe(kind === "anlam" ? word.meanings.join(", ") : word.term);
        }
      }
    }
  });
});

describe("soru üretimi", () => {
  const words = WORD_LISTS.find((l) => l.id === "yds-isim-sifat")!.words;

  it("ortak anlamlı kelimeler aynı soruda ve aynı eşleştirme turunda çıkmaz", () => {
    const adequate = words.find((w) => w.term === "adequate")!;
    const sufficient = words.find((w) => w.term === "sufficient")!;
    expect(sharesMeaning(adequate, sufficient)).toBe(true);
    for (let s = 0; s < 200; s++) expect(makeQuestion(adequate, words, "kelime", seeded(s)).choices).not.toContain("sufficient");
    expect(matchingSet([adequate, sufficient, ...words], 3)).not.toContain(sufficient);
  });

  it("karışık testte iki yön de vardır", () => {
    expect(new Set(makeMixedQuiz(words.slice(0, 4), words, seeded(2)).map((q) => q.kind))).toEqual(new Set(["anlam", "kelime"]));
  });
});

describe("ilerleme", () => {
  const words = WORD_LISTS[0].words.slice(0, 5);
  const [a, b] = words.map((w) => w.id);

  it("araya zaman girerek üç kez bilinen kelime öğrenilir, yanlışta başa döner", () => {
    let p: ListProgress = {};
    p = answerWord(p, a, true, 0);
    p = answerWord(p, a, true, 1000);
    expect(p[a]).toEqual({ box: 1, at: 0 });
    p = answerWord(p, a, true, DAY);
    p = answerWord(p, a, true, 4 * DAY);
    expect(p[a].box).toBe(LEARNED_BOX);
    expect(progressStats([a, b], p, 4 * DAY)).toEqual({ total: 2, learned: 1, learning: 0, due: 0 });
    expect(progressStats([a, b], p, 14 * DAY).due).toBe(1);
    expect(answerWord(p, a, false, 5 * DAY)[a].box).toBe(0);
  });

  it("önce tekrar zamanı gelenler, sonra yeniler sorulur", () => {
    let p = answerWord({}, a, false, 0);
    p = answerWord(p, b, true, 0);
    expect(pickWords(words, p, 1, 1000, seeded(3)).map((w) => w.id)).toEqual([a]);
    expect(pickWords(words, p, 4, 1000, seeded(3)).map((w) => w.id)).not.toContain(b);
    expect(pickWords(words, p, 99, 1000, seeded(3))).toHaveLength(5);
  });

  it("bozuk kayıtları atlar", () => {
    expect(readProgress(null)).toEqual({});
    expect(readProgress({ l: { x: { box: 9, at: 1 }, y: { box: 1, at: 5 }, z: 3 }, m: [] })).toEqual({ l: { y: { box: 1, at: 5 } } });
  });
});

describe("sayısal alıştırmalar", () => {
  const nums = (t: string) => (t.match(/\d+/g) ?? []).map(Number);
  /** Cevabı soru metnindeki sayılardan, üretimden bağımsız olarak denetler. */
  const holds: Record<NumericTopic, (n: number[], x: number) => boolean> = {
    yuzde: ([p, part], x) => x * p === part * 100,
    oran: ([a, b, total], x) => (total - x) * b === x * a,
    yas: ([sum, years], x) => sum - x + years === 2 * (x + years) && sum - 2 * x >= 18,
    isci: ([a, b], x) => x * (a + b) === a * b,
    hiz: ([d, v1, v2], x) => x * (v1 + v2) === d,
    karisim: ([p, m, q], x) => m * p === (m + x) * q,
    kar: ([cost, up, down], x) => cost * (100 + up) * (100 - down) === x * 10000,
    ortalama: ([n, avg, next], x) => n * avg + x === (n + 1) * next,
  };

  it.each(Object.keys(NUMERIC_TOPICS) as NumericTopic[])("%s: cevap doğru, şıklar farklı ve pozitif", (topic) => {
    for (let s = 0; s < 500; s++) {
      const q = makeNumericQuestion(topic, seeded(s * 7919));
      expect(holds[topic](nums(q.text), q.choices[q.answer]), q.text).toBe(true);
      expect(new Set(q.choices).size).toBe(5);
      expect(q.choices.every((c) => Number.isInteger(c) && c > 0)).toBe(true);
      expect(q.text + q.solution.join()).not.toMatch(/undefined|NaN|\d\.\d/);
    }
  });

  it("konular dengeli dağılır, soru tekrarlanmaz", () => {
    const quiz = makeNumericQuiz(["yuzde", "hiz"], 10, seeded(5));
    expect(quiz.filter((q) => q.topic === "yuzde")).toHaveLength(5);
    expect(new Set(quiz.map((q) => q.text)).size).toBe(10);
  });

  it("ek yazımı", () => {
    expect([24, 30, 40, 26, 100].map(copula)).toEqual(["tür", "dur", "tır", "dır", "dür"]);
  });
});
