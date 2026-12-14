/**
 * Kabul tahmini: adayın puanlarını bir ilanın şartlarıyla karşılaştırır.
 *
 * İki aşamalıdır:
 * 1. Şartlar: ALES, not ortalaması, yabancı dil ve alan. Biri sağlanmıyorsa ilan "şartları sağlamıyor" olur.
 * 2. İhtimal: ilanın değerlendirme ağırlıklarıyla adayın tahmini puanı hesaplanır ve programın taban puanıyla
 *    karşılaştırılır. Taban puanı yönetici girdiyse (`evaluation.lastCutoff`) o kullanılır; girilmediyse ilanın
 *    alt sınırlarından ve kontenjandan tahmin edilir.
 *
 * Geçmiş yılların kabul verisi biriktikçe tahmin bu taban puanlarıyla iyileşir. Hesap yalnızca bu dosyadadır;
 * web sitesi ve mobil uygulama aynı fonksiyonu çağırır.
 */
import type { AlesType, Degree, Field, LanguageExam } from "./catalog";
import type { AlesOption, AlesRule, GpaRule, LanguageOption, LanguageRequirement, ListingDetails } from "./listing";
import type { ObjectNode } from "./schema";
import { ALES_TYPES, FIELDS, entries } from "./catalog";
import { formatNumber } from "./text";

/* ------------------------------------------------------------------ adayın bilgileri */

/** Adayın puanları. Hepsi isteğe bağlıdır; eksik bilgi "bilinmiyor" olarak gösterilir. */
export type ApplicantProfile = {
  /** ALES puanları, puan türüne göre. */
  ales?: Partial<Record<AlesType, number>>;
  /** Lisans not ortalaması, 4'lük sistem. */
  gpa4?: number;
  /** Lisans not ortalaması, 100'lük sistem. 4'lük yazılmamışsa kullanılır. */
  gpa100?: number;
  /** Yüksek lisans not ortalaması, 4'lük (doktora başvuruları için). */
  masterGpa4?: number;
  /** Yabancı dil sınavları. */
  languages?: { exam: ApplicantLanguageExam; score: number }[];
  /** Lisans mezuniyet alanı. */
  field?: Field;
};

/** Adayın girebileceği dil sınavları (üniversitenin kendi sınavı adaya göre değil ilana göre değiştiğinden yok). */
export const APPLICANT_LANGUAGE_EXAMS = {
  YDS: "YDS / e-YDS",
  YOKDIL: "YÖKDİL",
  TOEFL: "TOEFL iBT",
  IELTS: "IELTS",
  PTE: "PTE Akademik",
} as const satisfies Partial<Record<LanguageExam, string>>;
export type ApplicantLanguageExam = keyof typeof APPLICANT_LANGUAGE_EXAMS;

const LANGUAGE_MAX: Record<ApplicantLanguageExam, number> = { YDS: 100, YOKDIL: 100, TOEFL: 120, IELTS: 9, PTE: 90 };

/** "Puanlarım" formu ve kayıtlı bilginin denetimi için şema. */
export const APPLICANT_SCHEMA: ObjectNode = {
  kind: "object",
  label: "Puanlarım",
  fields: {
    ales: {
      kind: "object",
      label: "ALES",
      inline: true,
      fields: Object.fromEntries(entries(ALES_TYPES).map(([key, label]) => [key, { kind: "number", label, min: 0, max: 100 }])),
    },
    gpa4: { kind: "number", label: "Lisans not ortalaması (4'lük)", min: 0, max: 4 },
    gpa100: { kind: "number", label: "Lisans not ortalaması (100'lük)", min: 0, max: 100, hint: "Yalnızca 4'lük not ortalaman yoksa." },
    masterGpa4: { kind: "number", label: "Yüksek lisans not ortalaması (4'lük)", min: 0, max: 4, hint: "Doktora başvuruları için." },
    languages: {
      kind: "list",
      label: "Yabancı dil sınavları",
      itemName: "Sınav",
      max: 5,
      item: {
        kind: "object",
        label: "Sınav",
        inline: true,
        fields: {
          exam: { kind: "enum", label: "Sınav", options: entries(APPLICANT_LANGUAGE_EXAMS), required: true },
          score: { kind: "number", label: "Puan", min: 0, max: 120, required: true },
        },
      },
    },
    field: { kind: "enum", label: "Lisans alanın", options: entries(FIELDS) },
  },
};

/** Profilde tahmine yetecek kadar bilgi var mı? */
export function hasScores(profile: ApplicantProfile | null | undefined): boolean {
  if (!profile) return false;
  const ales = Object.values(profile.ales ?? {}).some((v) => typeof v === "number");
  return ales || profile.gpa4 !== undefined || profile.gpa100 !== undefined;
}

/* ------------------------------------------------------------------ not ortalaması dönüşümü */

/**
 * YÖK'ün 4'lük sistemden 100'lük sisteme dönüşüm tablosu (2,00 → 53,33; 3,00 → 76,66; 4,00 → 100).
 * 2,00'nin altı tabloda yok; orada doğrusal sıfıra iner.
 */
export function gpa4To100(gpa: number): number {
  const value = gpa >= 2 ? 53.33 + (gpa - 2) * 23.335 : gpa * 26.665;
  return Math.round(Math.min(100, Math.max(0, value)) * 100) / 100;
}

export function gpa100To4(score: number): number {
  const value = score >= 53.33 ? 2 + (score - 53.33) / 23.335 : score / 26.665;
  return Math.round(Math.min(4, Math.max(0, value)) * 100) / 100;
}

function applicantGpa4(p: ApplicantProfile): number | undefined {
  if (p.gpa4 !== undefined) return p.gpa4;
  return p.gpa100 !== undefined ? gpa100To4(p.gpa100) : undefined;
}

function applicantGpa100(p: ApplicantProfile): number | undefined {
  if (p.gpa100 !== undefined) return p.gpa100;
  return p.gpa4 !== undefined ? gpa4To100(p.gpa4) : undefined;
}

/* ------------------------------------------------------------------ genel kurallarla tamamlama */

export type RuleLike = { institute: string; degree: Degree; details: ListingDetails };

/**
 * İlanda yazmayan ALES, not ortalaması ve dil şartlarını üniversitenin genel kuralından tamamlar.
 * Önce aynı enstitünün kuralına, yoksa üniversitenin tamamı için yazılmış kurala bakılır.
 */
export function withUniversityRules(details: ListingDetails, rules: RuleLike[], degree: Degree, institute: string | null): ListingDetails {
  const rule =
    rules.find((r) => r.degree === degree && institute && r.institute === institute) ?? rules.find((r) => r.degree === degree && r.institute === "");
  if (!rule) return details;
  return {
    ...details,
    ales: details.ales ?? rule.details.ales,
    gpa: details.gpa ?? rule.details.gpa,
    language: details.language ?? rule.details.language,
  };
}

/* ------------------------------------------------------------------ sonuç */

export type CheckStatus = "ok" | "fail" | "unknown";
export type Check = {
  key: "ales" | "gpa" | "master-gpa" | "language" | "field";
  status: CheckStatus;
  label: string;
  /** Adaya gösterilecek açıklama: "SAY 78 ≥ 70" */
  detail: string;
};

export type Band = "yuksek" | "orta" | "dusuk" | "sartlar-saglanmiyor" | "bilinmiyor" | "alim-yok";

export const BAND_LABELS: Record<Band, string> = {
  yuksek: "Yüksek",
  orta: "Orta",
  dusuk: "Düşük",
  "sartlar-saglanmiyor": "Şartları sağlamıyorsun",
  bilinmiyor: "Puanlarını gir",
  "alim-yok": "Bu dönem alım yok",
};

export type Prediction = {
  band: Band;
  /** Kabul ihtimali, yüzde. Şartlar sağlanmıyorsa ya da hesaplanamıyorsa null. */
  chance: number | null;
  /** Adayın tahmini değerlendirme puanı (100 üzerinden). */
  score: number | null;
  /** Karşılaştırılan taban puanı ve nereden geldiği. */
  cutoff: number | null;
  cutoffSource: "ilan" | "tahmin" | null;
  checks: Check[];
  /** Hesabın dayandığı varsayımlar: "Mülakat puanın 70 sayıldı." */
  assumptions: string[];
};

export type ListingForPrediction = {
  degree: Degree;
  accepting: boolean;
  quota_total?: number | null;
  /** Programın alanı. */
  field?: Field | null;
  details: ListingDetails;
};

/* ------------------------------------------------------------------ şart kontrolleri */

const isDoctoral = (degree: Degree) => degree === "doktora" || degree === "sanatta-yeterlik";
const ABBR: Record<AlesType, string> = { SAY: "SAY", SOZ: "SÖZ", EA: "EA" };

/** Adayın not ortalamasına göre geçerli ALES seçenekleri (koşullu şartlar dahil). */
function alesOptionsFor(ales: AlesRule, gpa4: number | undefined): AlesOption[] | null {
  if (gpa4 !== undefined) {
    const variant = ales.variants?.find(
      (v) => (v.gpaMin !== undefined || v.gpaMax !== undefined) && gpa4 >= (v.gpaMin ?? 0) && gpa4 <= (v.gpaMax ?? 4),
    );
    if (variant) return variant.options;
  }
  if (ales.options?.length) return ales.options;
  return null;
}

/** Kabul edilen puan türlerinden adayın en yüksek ALES puanı. */
function bestAles(p: ApplicantProfile, ales: AlesRule | undefined): { type: AlesType | null; score: number } | null {
  const scores = p.ales ?? {};
  const options = ales?.required ? alesOptionsFor(ales, applicantGpa4(p)) : null;
  const types = options ? options.map((o) => o.type) : (Object.keys(ALES_TYPES) as AlesType[]);
  let best: { type: AlesType | null; score: number } | null = null;
  for (const type of types) {
    const score = scores[type];
    if (typeof score === "number" && (!best || score > best.score)) best = { type, score };
  }
  return best;
}

function checkAles(p: ApplicantProfile, ales: AlesRule | undefined): Check | null {
  if (!ales?.required) return null;
  const label = "ALES";
  const scores = p.ales ?? {};
  const options = alesOptionsFor(ales, applicantGpa4(p));
  const substitutes = ales.substitutes?.length ? ` İlan ${ales.substitutes.map((s) => s.name ?? s.exam).join(", ")} de kabul ediyor.` : "";

  if (options) {
    const passing = options.filter((o) => typeof scores[o.type] === "number" && scores[o.type]! >= o.min);
    if (passing.length) {
      const o = passing[0];
      return { key: "ales", status: "ok", label, detail: `${ABBR[o.type]} ${formatNumber(scores[o.type]!)}, en az ${formatNumber(o.min)} isteniyor.` };
    }
    const tried = options.filter((o) => typeof scores[o.type] === "number");
    const wanted = options.map((o) => `${ABBR[o.type]} ${formatNumber(o.min)}`).join(" ya da ");
    if (!tried.length) return { key: "ales", status: "unknown", label, detail: `${wanted} isteniyor; bu puan türünde puanını girmedin.${substitutes}` };
    const o = tried[0];
    return { key: "ales", status: "fail", label, detail: `${ABBR[o.type]} ${formatNumber(scores[o.type]!)}; ${wanted} isteniyor.${substitutes}` };
  }

  if (ales.min !== undefined) {
    const best = bestAles(p, undefined);
    if (!best) return { key: "ales", status: "unknown", label, detail: `En az ${formatNumber(ales.min)} isteniyor; ALES puanını girmedin.${substitutes}` };
    const ok = best.score >= ales.min;
    return {
      key: "ales",
      status: ok ? "ok" : "fail",
      label,
      detail: `En yüksek puanın ${formatNumber(best.score)}; programın puan türünde en az ${formatNumber(ales.min)} isteniyor.${ok ? " Puan türünü ilandan kontrol et." : ""}`,
    };
  }
  return { key: "ales", status: "unknown", label, detail: "ALES isteniyor; alt sınır ilanda yazmıyor." };
}

function checkGpa(p: ApplicantProfile, gpa: GpaRule | undefined): Check | null {
  if (!gpa || (gpa.min4 === undefined && gpa.min100 === undefined)) return null;
  const label = "Lisans not ortalaması";
  if (gpa.min4 !== undefined) {
    const own = applicantGpa4(p);
    if (own === undefined) return { key: "gpa", status: "unknown", label, detail: `En az ${formatNumber(gpa.min4, 2)} isteniyor; not ortalamanı girmedin.` };
    const converted = p.gpa4 === undefined ? " (100'lük notundan çevrildi)" : "";
    return {
      key: "gpa",
      status: own >= gpa.min4 ? "ok" : "fail",
      label,
      detail: `${formatNumber(own, 2)}${converted}; en az ${formatNumber(gpa.min4, 2)} isteniyor.`,
    };
  }
  const own = applicantGpa100(p);
  if (own === undefined) return { key: "gpa", status: "unknown", label, detail: `En az ${formatNumber(gpa.min100!)}/100 isteniyor; not ortalamanı girmedin.` };
  return { key: "gpa", status: own >= gpa.min100! ? "ok" : "fail", label, detail: `${formatNumber(own)}/100; en az ${formatNumber(gpa.min100!)} isteniyor.` };
}

function checkMasterGpa(p: ApplicantProfile, gpa: GpaRule | undefined, degree: Degree): Check | null {
  if (!isDoctoral(degree) || gpa?.masterMin4 === undefined) return null;
  const label = "Yüksek lisans not ortalaması";
  if (p.masterGpa4 === undefined) return { key: "master-gpa", status: "unknown", label, detail: `En az ${formatNumber(gpa.masterMin4, 2)} isteniyor; girmedin.` };
  return {
    key: "master-gpa",
    status: p.masterGpa4 >= gpa.masterMin4 ? "ok" : "fail",
    label,
    detail: `${formatNumber(p.masterGpa4, 2)}; en az ${formatNumber(gpa.masterMin4, 2)} isteniyor.`,
  };
}

/** YDS ile YÖKDİL ayrı sınavlardır; ilan hangisini yazdıysa o aranır. */
function optionStatus(p: ApplicantProfile, option: LanguageOption): CheckStatus {
  if (option.exam === "KURUM" || option.exam === "DIGER" || option.exam === "CAE" || option.exam === "CPE") return "unknown";
  if (option.min === undefined) return "unknown";
  const own = (p.languages ?? []).filter((l) => l.exam === option.exam);
  if (!own.length) return "unknown";
  return own.some((l) => l.score >= option.min!) ? "ok" : "fail";
}

function checkLanguage(p: ApplicantProfile, language: LanguageRequirement | undefined): Check | null {
  if (!language?.required || !language.rules?.length) return null;
  const statuses = language.rules.map((rule) => {
    const each = rule.options.map((o) => optionStatus(p, o));
    if (each.includes("ok")) return "ok";
    if (each.includes("unknown")) return "unknown";
    return "fail";
  });
  const status: CheckStatus = statuses.includes("fail") ? "fail" : statuses.includes("unknown") ? "unknown" : "ok";
  const wanted = language.rules
    .map((rule) => rule.options.map((o) => `${o.name ?? o.exam}${o.min !== undefined ? ` ${formatNumber(o.min)}` : o.grade ? ` ${o.grade}` : ""}`).join(" / "))
    .join("; ");
  const detail =
    status === "ok"
      ? `Sağlıyorsun (${wanted}).`
      : status === "fail"
        ? `Puanın yetmiyor: ${wanted} isteniyor.`
        : `${wanted} isteniyor. Girdiğin sınavlarla karşılaştırılamadı; belgeni ilana göre kontrol et.`;
  return { key: "language", status, label: "Yabancı dil", detail };
}

function checkField(p: ApplicantProfile, listing: ListingForPrediction): Check | null {
  const bg = listing.details.background;
  if (!p.field || !listing.field || bg?.anyField || p.field === listing.field) return null;
  return {
    key: "field",
    status: "unknown",
    label: "Alan",
    detail: "Lisans alanın programın alanından farklı. Alan dışı başvurularda ek şartlar ya da bilimsel hazırlık istenebilir.",
  };
}

/* ------------------------------------------------------------------ ihtimal */

type Part = "ales" | "gpa" | "language" | "other";

/** İlandaki ağırlık kalemini tanır: "ALES", "Lisans not ortalaması", "Yabancı dil", "Mülakat" ... */
function partOf(item: string): Part {
  const t = item.toLocaleLowerCase("tr");
  if (t.includes("ales") || t.includes("gre") || t.includes("gmat")) return "ales";
  if (t.includes("ortalama") || t.includes("not") || t.includes("gno") || t.includes("lisans")) return "gpa";
  if (t.includes("dil") || t.includes("yds") || t.includes("yökdil") || t.includes("toefl")) return "language";
  return "other";
}

/** YÖK yönetmeliğinde ALES en az %50'dir; ilanda ağırlık yoksa yaygın dağılım kullanılır. */
const DEFAULT_WEIGHTS: Record<Part, number> = { ales: 50, gpa: 30, language: 0, other: 20 };
/** Mülakat ve bilim sınavında adayın alacağı puan bilinmediğinden ortalama bir değer varsayılır. */
const ASSUMED_OTHER = 70;
const ASSUMED_LANGUAGE = 60;

function weightsOf(details: ListingDetails, alesRequired: boolean): Record<Part, number> {
  const w: Record<Part, number> = { ales: 0, gpa: 0, language: 0, other: 0 };
  const listed = details.evaluation?.weights ?? [];
  if (listed.length) for (const { item, percent } of listed) w[partOf(item)] += percent;
  else Object.assign(w, DEFAULT_WEIGHTS);
  if (!alesRequired && !listed.length) {
    w.gpa += w.ales * 0.6;
    w.other += w.ales * 0.4;
    w.ales = 0;
  }
  const total = w.ales + w.gpa + w.language + w.other;
  if (total <= 0) return { ...DEFAULT_WEIGHTS };
  for (const k of Object.keys(w) as Part[]) w[k] = (w[k] / total) * 100;
  return w;
}

function languageScore(p: ApplicantProfile): number | undefined {
  const yds = (p.languages ?? []).filter((l) => l.exam === "YDS" || l.exam === "YOKDIL").map((l) => l.score);
  if (yds.length) return Math.max(...yds);
  const other = (p.languages ?? []).map((l) => (l.score / LANGUAGE_MAX[l.exam]) * 100);
  return other.length ? Math.max(...other) : undefined;
}

/** Taban puanı tahmini: alt sınırların biraz üstü; kontenjan küçükse rekabet artar. */
function estimateCutoff(listing: ListingForPrediction, details: ListingDetails, w: Record<Part, number>): number {
  const alesMins = [...(details.ales?.options ?? []), ...(details.ales?.variants ?? []).flatMap((v) => v.options)].map((o) => o.min);
  const alesFloor = alesMins.length ? Math.min(...alesMins) : (details.ales?.min ?? 55);
  const gpaFloor = details.gpa?.min100 ?? (details.gpa?.min4 !== undefined ? gpa4To100(details.gpa.min4) : 60);
  const ydsFloors = (details.language?.rules ?? []).flatMap((r) => r.options.filter((o) => o.exam === "YDS" || o.exam === "YOKDIL").map((o) => o.min ?? 0));
  const langFloor = ydsFloors.length ? Math.max(...ydsFloors) : 55;

  const ref = {
    ales: Math.min(95, Math.max(alesFloor, 55) + 12),
    gpa: Math.min(95, Math.max(gpaFloor, 60) + 10),
    language: Math.min(95, langFloor + 10),
    other: ASSUMED_OTHER,
  };
  let cutoff = (w.ales * ref.ales + w.gpa * ref.gpa + w.language * ref.language + w.other * ref.other) / 100;
  const quota = listing.quota_total;
  if (typeof quota === "number") {
    if (quota <= 3) cutoff += 4;
    else if (quota <= 8) cutoff += 2;
    else if (quota >= 30) cutoff -= 3;
    else if (quota >= 15) cutoff -= 1.5;
  }
  const passMark = details.evaluation?.passMark;
  if (passMark !== undefined) cutoff = Math.max(cutoff, passMark);
  return Math.round(Math.min(95, cutoff) * 10) / 10;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function predict(profile: ApplicantProfile | null | undefined, listing: ListingForPrediction): Prediction {
  const p = profile ?? {};
  const d = listing.details;
  const checks = [checkAles(p, d.ales), checkGpa(p, d.gpa), checkMasterGpa(p, d.gpa, listing.degree), checkLanguage(p, d.language), checkField(p, listing)].filter(
    (c): c is Check => c !== null,
  );
  const empty: Prediction = { band: "bilinmiyor", chance: null, score: null, cutoff: null, cutoffSource: null, checks, assumptions: [] };

  if (!listing.accepting) return { ...empty, band: "alim-yok" };
  if (!hasScores(p)) return empty;
  if (checks.some((c) => c.status === "fail")) return { ...empty, band: "sartlar-saglanmiyor" };

  const alesRequired = Boolean(d.ales?.required);
  const w = weightsOf(d, alesRequired);
  const assumptions: string[] = [];

  const ales = bestAles(p, d.ales);
  const gpa = isDoctoral(listing.degree) && p.masterGpa4 !== undefined ? gpa4To100(p.masterGpa4) : applicantGpa100(p);
  // Ağırlığı olan bir kalemin puanı yoksa ihtimal hesaplanmaz; aday o puanı girince hesaplanır.
  if ((w.ales > 0 && !ales) || (w.gpa > 0 && gpa === undefined)) return empty;

  let lang = languageScore(p);
  if (w.language > 0 && lang === undefined) {
    lang = ASSUMED_LANGUAGE;
    assumptions.push(`Dil puanın girilmediği için ${ASSUMED_LANGUAGE} sayıldı.`);
  }
  if (w.other > 0) assumptions.push(`Mülakat ve bilim sınavında ${ASSUMED_OTHER} alacağın varsayıldı.`);
  if (isDoctoral(listing.degree) && p.masterGpa4 !== undefined && w.gpa > 0) assumptions.push("Not ortalaması olarak yüksek lisans ortalaman kullanıldı.");

  let score = (w.ales * (ales?.score ?? 0) + w.gpa * (gpa ?? 0) + w.language * (lang ?? 0) + w.other * ASSUMED_OTHER) / 100;
  if (checks.some((c) => c.key === "field")) {
    score -= 3;
    assumptions.push("Alan dışı başvuru olduğu için puanın 3 düşük tutuldu.");
  }

  const known = d.evaluation?.lastCutoff;
  const cutoff = known ?? estimateCutoff(listing, d, w);
  if (known === undefined) assumptions.push("Taban puanı ilanın alt sınırlarından ve kontenjandan tahmin edildi.");

  const raw = 100 / (1 + Math.exp(-(score - cutoff) / 4));
  let chance = Math.round(Math.min(97, Math.max(3, raw)));
  // Doğrulanamayan şart varken ihtimal biraz temkinli gösterilir.
  if (checks.some((c) => c.status === "unknown")) chance = Math.max(3, chance - 5);

  const band: Band = chance >= 65 ? "yuksek" : chance >= 35 ? "orta" : "dusuk";
  return { band, chance, score: round1(score), cutoff: round1(cutoff), cutoffSource: known === undefined ? "tahmin" : "ilan", checks, assumptions };
}
