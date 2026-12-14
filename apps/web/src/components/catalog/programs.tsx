"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import clsx from "clsx";
import {
  DEGREES,
  DEGREE_SHORT,
  FIELDS,
  TEACHING_LANGUAGES,
  alesSummary,
  applicationState,
  entries,
  formatNumber,
  gpaSummary,
  hasScores,
  languageSummary,
  type ApplicantProfile,
  type Prediction,
} from "@lisansustu/core";
import { useAuth } from "@/components/auth/auth-provider";
import { compareText, searchable } from "@/lib/admin/format";
import { getMyProfile, listListingOverviews, listRules, type ListingOverview } from "@/lib/catalog/data";
import { useLoad } from "@/lib/admin/use-load";
import { ChancePill, DEADLINE_STYLE, deadlineText, predictFor } from "./format";
import { ScoreSummary } from "./score-summary";

type Row = { listing: ListingOverview; prediction: Prediction; open: boolean };
type Sort = "ihtimal" | "son-basvuru" | "universite";

const BAND_ORDER = { yuksek: 0, orta: 1, dusuk: 2, bilinmiyor: 3, "sartlar-saglanmiyor": 4, "alim-yok": 5 } as const;

export function ProgramsPage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(`programlar:${user?.id ?? ""}`, async () => {
    const [listings, rules, profile] = await Promise.all([listListingOverviews(), listRules(), user ? getMyProfile(user.id) : Promise.resolve(null)]);
    return { listings, rules, profile };
  });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8">
      <h1 className="text-3xl font-black text-navy md:text-4xl">Programlar</h1>
      <p className="mt-2 font-semibold text-navy-muted">Yüksek lisans ve doktora ilanları, şartları ve senin için kabul tahmini.</p>
      {error && (
        <div role="alert" className="mt-6 rounded-2xl bg-red-50 px-4 py-3 font-bold text-red-700">
          {error}{" "}
          <button className="underline" onClick={reload}>
            Tekrar dene
          </button>
        </div>
      )}
      {loading && <div className="mt-8 h-96 animate-pulse rounded-3xl bg-navy-soft" role="status" aria-label="Yükleniyor" />}
      {data && <ProgramList listings={data.listings} rules={data.rules} profile={data.profile} />}
    </div>
  );
}

function ProgramList({ listings, rules, profile }: { listings: ListingOverview[]; rules: Awaited<ReturnType<typeof listRules>>; profile: ApplicantProfile | null }) {
  const [query, setQuery] = useState("");
  const [degree, setDegree] = useState("");
  const [field, setField] = useState("");
  const [city, setCity] = useState("");
  const [university, setUniversity] = useState("");
  const [language, setLanguage] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [sort, setSort] = useState<Sort>(hasScores(profile) ? "ihtimal" : "son-basvuru");
  const [now] = useState(() => new Date());
  const [filtersOpen, setFiltersOpen] = useState(false);

  const rows = useMemo<Row[]>(
    () =>
      listings.map((listing) => ({
        listing,
        prediction: predictFor(listing, profile, rules),
        open: listing.accepting && applicationState(listing.application_start, listing.application_end, now).state !== "kapandi",
      })),
    [listings, rules, profile, now],
  );

  const cities = useMemo(() => [...new Set(listings.map((l) => l.city).filter((c): c is string => Boolean(c)))].sort(compareText), [listings]);
  const universities = useMemo(
    () => [...new Map(listings.map((l) => [l.university_id, l.university_short_name ?? l.university_name])).entries()].sort((a, b) => compareText(a[1], b[1])),
    [listings],
  );

  const shown = useMemo(() => {
    const q = searchable(query);
    const filtered = rows.filter(({ listing: l, prediction: p, open }) => {
      if (q && !searchable(`${l.program_name} ${l.university_name} ${l.university_short_name ?? ""} ${l.institute ?? ""}`).includes(q)) return false;
      if (degree && l.degree !== degree) return false;
      if (field && l.field !== field) return false;
      if (city && l.city !== city) return false;
      if (university && l.university_id !== university) return false;
      if (language && l.language !== language) return false;
      if (onlyOpen && !open) return false;
      if (onlyEligible && !(p.band === "yuksek" || p.band === "orta" || p.band === "dusuk")) return false;
      return true;
    });
    const end = (l: ListingOverview) => (l.application_end ? Date.parse(l.application_end) : Infinity);
    const byName = (a: Row, b: Row) => compareText(a.listing.university_short_name ?? a.listing.university_name, b.listing.university_short_name ?? b.listing.university_name) || compareText(a.listing.program_name, b.listing.program_name);
    return filtered.sort((a, b) => {
      if (a.open !== b.open) return a.open ? -1 : 1;
      if (sort === "ihtimal") return BAND_ORDER[a.prediction.band] - BAND_ORDER[b.prediction.band] || (b.prediction.chance ?? -1) - (a.prediction.chance ?? -1) || byName(a, b);
      if (sort === "son-basvuru") return end(a.listing) - end(b.listing) || byName(a, b);
      return byName(a, b);
    });
  }, [rows, query, degree, field, city, university, language, onlyOpen, onlyEligible, sort]);

  const filters = [degree, field, city, university, language].filter(Boolean).length + (onlyOpen ? 1 : 0) + (onlyEligible ? 1 : 0);
  const anySample = listings.some((l) => l.sample);
  const reset = () => {
    setDegree("");
    setField("");
    setCity("");
    setUniversity("");
    setLanguage("");
    setOnlyOpen(false);
    setOnlyEligible(false);
    setQuery("");
  };

  if (!listings.length) {
    return <p className="mt-10 rounded-3xl border-2 border-dashed border-navy-soft p-10 text-center font-bold text-navy-muted">Şu an yayında ilan yok. Yakında burada olacak.</p>;
  }

  return (
    <>
      {anySample && (
        <p className="mt-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800 ring-2 ring-amber-200">
          Kapalı deneme: “Örnek” etiketli ilanlar denemek için uydurulmuştur, gerçek değildir.
        </p>
      )}
      <ScoreSummary profile={profile} className="mt-5" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[17rem_1fr]">
        <aside>
          <div className="rounded-3xl border-2 border-navy-soft bg-white p-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                aria-expanded={filtersOpen}
                className="flex items-center gap-2 font-extrabold text-navy lg:pointer-events-none"
              >
                <SlidersHorizontal className="h-4 w-4" /> Filtreler{filters > 0 && ` (${filters})`}
              </button>
              {filters > 0 && (
                <button type="button" onClick={reset} className="text-xs font-extrabold text-navy-muted underline">
                  Temizle
                </button>
              )}
            </div>
            <div className={clsx("mt-4 space-y-3 lg:block", !filtersOpen && "hidden")}>
              <Select label="Derece" value={degree} onChange={setDegree} options={entries(DEGREES)} />
              <Select label="Alan" value={field} onChange={setField} options={entries(FIELDS)} />
              <Select label="Üniversite" value={university} onChange={setUniversity} options={universities} />
              <Select label="Şehir" value={city} onChange={setCity} options={cities.map((c) => [c, c] as [string, string])} />
              <Select label="Öğretim dili" value={language} onChange={setLanguage} options={entries(TEACHING_LANGUAGES)} />
              <Toggle label="Yalnızca başvurusu açık" checked={onlyOpen} onChange={setOnlyOpen} />
              <Toggle label="Yalnızca şartlarını sağladıklarım" checked={onlyEligible} onChange={setOnlyEligible} disabled={!hasScores(profile)} />
            </div>
          </div>
        </aside>

        <section aria-label="İlanlar">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Ara</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Program ya da üniversite ara"
                className="w-full rounded-2xl border-2 border-navy-soft bg-white py-3 pl-10 pr-4 font-semibold text-navy outline-hidden focus:border-navy"
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-bold text-navy-muted">
              Sırala
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-xl border-2 border-navy-soft bg-white px-3 py-2.5 font-bold text-navy">
                <option value="ihtimal">Kabul ihtimali</option>
                <option value="son-basvuru">Son başvuru</option>
                <option value="universite">Üniversite adı</option>
              </select>
            </label>
          </div>
          <p className="mt-4 text-sm font-bold text-navy-muted" role="status">
            {shown.length} ilan
          </p>
          {shown.length === 0 ? (
            <p className="mt-4 rounded-3xl border-2 border-dashed border-navy-soft p-10 text-center font-bold text-navy-muted">
              Bu filtrelere uyan ilan yok.{" "}
              <button onClick={reset} className="underline">
                Filtreleri temizle
              </button>
            </p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {shown.map((row) => (
                <li key={row.listing.id}>
                  <ListingCard row={row} now={now} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function ListingCard({ row, now }: { row: Row; now: Date }) {
  const { listing: l, prediction } = row;
  const deadline = deadlineText(l.application_start, l.application_end, now);
  const facts = [
    ["ALES", alesSummary(l.details.ales)],
    ["Not ort.", gpaSummary(l.details.gpa)],
    ["Dil", languageSummary(l.details.language)],
    ["Kontenjan", l.quota_total !== null ? formatNumber(l.quota_total) : ""],
  ].filter(([, v]) => v);
  return (
    <Link
      href={`/programlar/${l.id}`}
      className={clsx(
        "block rounded-3xl border-2 border-navy-soft bg-white p-4 shadow-[0_4px_0_var(--navy-soft)] transition-transform hover:-translate-y-0.5 md:p-5",
        !row.open && "opacity-75",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-navy px-2 py-0.5 text-xs font-extrabold text-white">{DEGREE_SHORT[l.degree]}</span>
            {l.language === "en" && <span className="rounded-lg bg-navy-soft px-2 py-0.5 text-xs font-extrabold text-navy">İngilizce</span>}
            {l.sample && <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800">Örnek</span>}
          </div>
          <h2 className="mt-2 text-lg font-black leading-tight text-navy md:text-xl">{l.program_name}</h2>
          <p className="mt-0.5 font-bold text-navy-muted">
            {l.university_name}
            {l.city ? ` · ${l.city}` : ""}
          </p>
        </div>
        <ChancePill prediction={prediction} />
      </div>
      {facts.length > 0 && (
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-1.5">
              <dt className="font-bold text-navy-muted">{k}</dt>
              <dd className="font-extrabold text-navy">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className={clsx("mt-3 text-sm font-extrabold", DEADLINE_STYLE[deadline.tone])}>{l.accepting ? deadline.text : "Bu dönem öğrenci almıyor"}</p>
    </Link>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: readonly (readonly [string, string])[] }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-extrabold uppercase tracking-wide text-navy-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border-2 border-navy-soft bg-white px-3 py-2.5 font-bold text-navy">
        <option value="">Hepsi</option>
        {options.map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}

function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={clsx("flex items-center gap-2 font-bold text-navy", disabled && "opacity-50")}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 accent-[var(--navy)]" />
      <span className="text-sm">{label}</span>
    </label>
  );
}
