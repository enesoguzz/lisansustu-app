/** ALES sayısal alıştırmaları. Sorular her seferinde yeni sayılarla üretilir; cevaplar tam sayıdır. */
import { pick, randomInt, shuffle, type Rng } from "./random";

export const NUMERIC_TOPICS = {
  yuzde: "Yüzde",
  oran: "Oran-orantı",
  yas: "Yaş",
  isci: "İşçi",
  hiz: "Hız",
  karisim: "Karışım",
  kar: "Kâr-zarar",
  ortalama: "Ortalama",
} as const;
export type NumericTopic = keyof typeof NUMERIC_TOPICS;

export interface NumericQuestion {
  topic: NumericTopic;
  text: string;
  /** Cevabın birimi: "km", "gün"… Yoksa boş. */
  unit: string;
  choices: number[];
  answer: number;
  /** Adım adım çözüm. */
  solution: string[];
}

interface Draft {
  text: string;
  unit?: string;
  value: number;
  /** Sık yapılan hataların sonuçları; şıklara önce bunlar girer. */
  traps: number[];
  solution: string[];
}

const GENERATORS: Record<NumericTopic, (rng: Rng) => Draft> = {
  yuzde(rng) {
    const p = pick(rng, [10, 20, 25, 40, 50, 60, 75]);
    const x = randomInt(rng, 3, 20) * 20;
    const part = (x * p) / 100;
    return {
      text: `Bir sayının %${p}'${POSSESSIVE[p]} ${part} olduğuna göre bu sayı kaçtır?`,
      value: x,
      traps: [Math.round((part * p) / 100), part + p, part * 2, x + 20],
      solution: [`Sayı x olsun: x · ${p}/100 = ${part}.`, `x = ${part} · 100 / ${p} = ${x}.`],
    };
  },
  oran(rng) {
    const [a, b] = pick(rng, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 7], [5, 6]] as const);
    const k = randomInt(rng, 4, 15);
    const total = (a + b) * k;
    return {
      text: `Bir sınıftaki kız öğrencilerin sayısının erkek öğrencilerin sayısına oranı ${a}/${b}'${RATIO_SUFFIX[b]}. Sınıfta ${total} öğrenci olduğuna göre erkek öğrenci sayısı kaçtır?`,
      value: b * k,
      traps: [a * k, (b - a) * k, b * k + k, total - k],
      solution: [`Kızlar ${a}k, erkekler ${b}k olsun: ${a}k + ${b}k = ${a + b}k = ${total}.`, `k = ${k}, erkekler ${b} · ${k} = ${b * k}.`],
    };
  },
  yas(rng) {
    const child = randomInt(rng, 5, 16);
    // Yaş farkı 20-32: x yıl sonra anne çocuğun 2 katı yaşta olur, o gün çocuğun yaşı bu farka eşittir.
    const gap = randomInt(rng, 20, 32);
    const years = gap - child;
    const parent = child + gap;
    return {
      text: `Bir annenin yaşı ile çocuğunun yaşının toplamı ${parent + child}'${copula(parent + child)}. ${years} yıl sonra annenin yaşı çocuğun yaşının 2 katı olacağına göre çocuk bugün kaç yaşındadır?`,
      value: child,
      traps: [child + years, parent, child + 2, child - 2],
      solution: [
        `${years} yıl sonra yaşları toplamı ${parent + child} + ${2 * years} = ${parent + child + 2 * years} olur.`,
        `O gün çocuk y, anne 2y yaşındadır: 3y = ${parent + child + 2 * years}, y = ${child + years}.`,
        `Bugün çocuk ${child + years} − ${years} = ${child} yaşındadır.`,
      ],
    };
  },
  isci(rng) {
    const [a, b, t] = pick(rng, [[3, 6, 2], [4, 12, 3], [6, 12, 4], [10, 15, 6], [12, 24, 8], [20, 30, 12], [9, 18, 6], [15, 30, 10], [5, 20, 4], [12, 36, 9]] as const);
    return {
      text: `Bir işi Ali tek başına ${a} günde, Berk tek başına ${b} günde bitirebiliyor. İkisi birlikte çalışırsa iş kaç günde biter?`,
      unit: "gün",
      value: t,
      traps: [Math.round((a + b) / 2), b - a, a + b, t + 1],
      solution: [`Bir günde işin 1/${a} + 1/${b} = ${a + b}/${a * b} kadarını yaparlar.`, `Süre ${a * b}/${a + b} = ${t} gündür.`],
    };
  },
  hiz(rng) {
    const v1 = randomInt(rng, 6, 11) * 10;
    const v2 = v1 - pick(rng, [10, 20]);
    const t = randomInt(rng, 2, 6);
    const d = (v1 + v2) * t;
    return {
      text: `Aralarında ${d} km olan iki şehirden aynı anda birbirine doğru yola çıkan iki aracın hızları saatte ${v1} km ve ${v2} km'dir. Araçlar kaç saat sonra karşılaşır?`,
      unit: "saat",
      value: t,
      traps: [Math.round(d / v1), Math.round(d / v2), t * 2, t + 1],
      solution: [`Birbirlerine saatte ${v1} + ${v2} = ${v1 + v2} km yaklaşırlar.`, `${d} / ${v1 + v2} = ${t} saat.`],
    };
  },
  karisim(rng) {
    const salt = randomInt(rng, 2, 8) * 6;
    const p = pick(rng, [20, 30, 40, 60]);
    const q = p / 2;
    const m1 = (salt * 100) / p;
    return {
      text: `Tuz oranı %${p} olan ${m1} gram tuzlu suya kaç gram su eklenirse tuz oranı %${q} olur?`,
      unit: "gram",
      value: m1,
      traps: [m1 / 2, m1 * 2, salt, m1 + salt],
      solution: [
        `Karışımda ${m1} · ${p}/100 = ${salt} gram tuz vardır; su eklenince tuz değişmez.`,
        `Yeni karışım ${salt} · 100 / ${q} = ${2 * m1} gram olmalıdır.`,
        `Eklenen su ${2 * m1} − ${m1} = ${m1} gramdır.`,
      ],
    };
  },
  kar(rng) {
    const cost = randomInt(rng, 2, 15) * 100;
    const up = pick(rng, [20, 30, 40, 50]);
    const down = pick(rng, [10, 20]);
    const label = (cost * (100 + up)) / 100;
    const price = (label * (100 - down)) / 100;
    return {
      text: `${cost} TL'ye alınan bir ürünün etiket fiyatı %${up} kârla belirleniyor, sonra etiket fiyatı üzerinden %${down} indirim yapılıyor. Ürün kaç TL'ye satılır?`,
      unit: "TL",
      value: price,
      traps: [(cost * (100 + up - down)) / 100, label, cost, label - down],
      solution: [`Etiket fiyatı ${cost} · ${100 + up}/100 = ${label} TL.`, `İndirimli fiyat ${label} · ${100 - down}/100 = ${price} TL.`],
    };
  },
  ortalama(rng) {
    const n = randomInt(rng, 4, 9);
    const avg = randomInt(rng, 12, 40);
    const rise = randomInt(rng, 1, 4);
    const added = (n + 1) * (avg + rise) - n * avg;
    return {
      text: `${n} sayının aritmetik ortalaması ${avg}'${copula(avg)}. Bu sayılara bir sayı daha eklenince ortalama ${avg + rise} oluyor. Eklenen sayı kaçtır?`,
      value: added,
      traps: [avg + rise, avg + 2 * rise, added - rise, n * rise],
      solution: [
        `Başta toplam ${n} · ${avg} = ${n * avg}.`,
        `Sonra toplam ${n + 1} · ${avg + rise} = ${(n + 1) * (avg + rise)}.`,
        `Eklenen sayı ${(n + 1) * (avg + rise)} − ${n * avg} = ${added}.`,
      ],
    };
  },
};

/** "%20'si", "%25'i"… */
const POSSESSIVE: Record<number, string> = { 10: "u", 20: "si", 25: "i", 40: "ı", 50: "si", 60: "ı", 75: "i" };
/** "2/3'tür", "3/4'tür"… */
const RATIO_SUFFIX: Record<number, string> = { 3: "tür", 4: "tür", 5: "tir", 6: "dır", 7: "dir" };

/** Sayıya gelen "-dır" ekinin yazımı: 24 → "tür", 30 → "dur", 40 → "tır". */
export function copula(n: number): string {
  const ones = ["", "dir", "dir", "tür", "tür", "tir", "dır", "dir", "dir", "dur"][n % 10];
  if (ones) return ones;
  const tens = ["", "dur", "dir", "dur", "tır", "dir", "tır", "tir", "dir", "dır"][Math.floor(n / 10) % 10];
  return tens || (n % 1000 ? "dür" : "dir");
}

export function makeNumericQuestion(topic: NumericTopic, rng: Rng): NumericQuestion {
  const d = GENERATORS[topic](rng);
  const wrong: number[] = [];
  const add = (v: number) => {
    if (Number.isInteger(v) && v > 0 && v !== d.value && !wrong.includes(v) && wrong.length < 4) wrong.push(v);
  };
  shuffle(rng, d.traps).forEach(add);
  // Tuzaklar çakıştıysa cevabın yakınındaki sayılarla tamamla.
  const step = d.value >= 100 ? 10 : d.value >= 20 ? 2 : 1;
  for (let i = 1; wrong.length < 4; i++) {
    add(d.value + i * step);
    add(d.value - i * step);
  }
  const choices = [d.value, ...wrong].sort((a, b) => a - b);
  return { topic, text: d.text, unit: d.unit ?? "", choices, answer: choices.indexOf(d.value), solution: d.solution };
}

/** Seçilen konulardan, konuları dengeli dağıtarak soru üretir. */
export function makeNumericQuiz(topics: readonly NumericTopic[], count: number, rng: Rng): NumericQuestion[] {
  const order: NumericTopic[] = [];
  while (order.length < count) order.push(...shuffle(rng, topics));
  const seen = new Set<string>();
  return order.slice(0, count).map((topic) => {
    let q = makeNumericQuestion(topic, rng);
    // Aynı soru bir testte iki kez çıkmasın; konu tekse ve seçenek azsa birkaç denemeden sonra kabul edilir.
    for (let i = 0; i < 20 && seen.has(q.text); i++) q = makeNumericQuestion(topic, rng);
    seen.add(q.text);
    return q;
  });
}
