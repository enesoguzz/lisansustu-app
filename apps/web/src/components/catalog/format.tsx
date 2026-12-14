import clsx from "clsx";
import { applicationState, formatDate, predict, withUniversityRules, type ApplicantProfile, type Band, type Prediction } from "@lisansustu/core";
import type { ListingOverview, PublicRule } from "@/lib/catalog/data";

/** İlanın, üniversitenin genel kurallarıyla tamamlanmış şartları üzerinden kabul tahmini. */
export function predictFor(listing: ListingOverview, profile: ApplicantProfile | null, rules: PublicRule[]): Prediction {
  const own = rules.filter((r) => r.university_id === listing.university_id);
  return predict(profile, {
    degree: listing.degree,
    accepting: listing.accepting,
    quota_total: listing.quota_total,
    field: listing.field,
    details: withUniversityRules(listing.details, own, listing.degree, listing.institute),
  });
}

export const BAND_STYLE: Record<Band, string> = {
  yuksek: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  orta: "bg-amber-50 text-amber-700 ring-amber-200",
  dusuk: "bg-rose-50 text-rose-700 ring-rose-200",
  "sartlar-saglanmiyor": "bg-slate-100 text-slate-600 ring-slate-200",
  bilinmiyor: "bg-navy-soft text-navy ring-navy-soft",
  "alim-yok": "bg-slate-100 text-slate-500 ring-slate-200",
};

const BAND_TEXT: Record<Band, string> = {
  yuksek: "Yüksek ihtimal",
  orta: "Orta ihtimal",
  dusuk: "Düşük ihtimal",
  "sartlar-saglanmiyor": "Şartları sağlamıyor",
  bilinmiyor: "Puanını gir",
  "alim-yok": "Bu dönem alım yok",
};

/** Kartlardaki küçük kabul tahmini etiketi. */
export function ChancePill({ prediction, className }: { prediction: Prediction; className?: string }) {
  const { band, chance } = prediction;
  return (
    <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-extrabold ring-2", BAND_STYLE[band], className)}>
      {chance !== null && <span className="text-sm font-black">%{chance}</span>}
      {BAND_TEXT[band]}
    </span>
  );
}

/** "Son başvuru 26 Aralık · 12 gün kaldı", "Başvuru kapandı", "20 Aralık'ta başlıyor" */
export function deadlineText(start: string | null, end: string | null, now = new Date()): { text: string; tone: "open" | "soon" | "closed" | "none" } {
  const { state, days } = applicationState(start, end, now);
  const day = (iso: string | null) => (iso ? formatDate(isoDay(iso)).replace(/ \d{4}$/, "") : "");
  if (state === "kapandi") return { text: "Başvuru kapandı", tone: "closed" };
  if (state === "yakinda") return { text: `Başvurular ${day(start)} tarihinde başlıyor`, tone: "soon" };
  if (state === "acik") {
    const left = days === 0 ? "bugün son gün" : `${days} gün kaldı`;
    return { text: `Son başvuru ${day(end)} · ${left}`, tone: "open" };
  }
  return { text: "Başvuru tarihi belli değil", tone: "none" };
}

/** Türkiye saatine göre takvim günü: "2026-12-26" */
function isoDay(iso: string): string {
  return new Date(Date.parse(iso) + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

export const DEADLINE_STYLE = {
  open: "text-emerald-700",
  soon: "text-amber-700",
  closed: "text-slate-500",
  none: "text-navy-muted",
} as const;

/** Kullanıcının yazdığı sayıyı okur: "3,25" → 3.25. Boşsa undefined, okunamıyorsa NaN. */
export function parseNumber(text: string): number | undefined {
  const t = text.trim().replace(",", ".");
  if (!t) return undefined;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

/** Formda gösterim: 3.25 → "3,25" */
export function showNumber(value: number | undefined): string {
  return value === undefined ? "" : String(value).replace(".", ",");
}
