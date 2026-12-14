"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { APPLICANT_LANGUAGE_EXAMS, APPLICANT_SCHEMA, FIELDS, check, entries, hasErrors, type AlesType, type ApplicantLanguageExam, type ApplicantProfile } from "@lisansustu/core";
import { useAuth } from "@/components/auth/auth-provider";
import { useLoad } from "@/lib/admin/use-load";
import { getMyProfile, saveMyProfile } from "@/lib/catalog/data";
import { parseNumber, showNumber } from "./format";

type Draft = {
  ales: Record<AlesType, string>;
  gpaScale: "4" | "100";
  gpa: string;
  masterGpa4: string;
  languages: { exam: ApplicantLanguageExam; score: string }[];
  field: string;
};

function toDraft(p: ApplicantProfile): Draft {
  return {
    ales: { SAY: showNumber(p.ales?.SAY), SOZ: showNumber(p.ales?.SOZ), EA: showNumber(p.ales?.EA) },
    gpaScale: p.gpa4 === undefined && p.gpa100 !== undefined ? "100" : "4",
    gpa: showNumber(p.gpa4 ?? p.gpa100),
    masterGpa4: showNumber(p.masterGpa4),
    languages: (p.languages ?? []).map((l) => ({ exam: l.exam, score: showNumber(l.score) })),
    field: p.field ?? "",
  };
}

/** Taslağı kaydedilecek biçime çevirir; okunamayan sayıyı yazan alanın adını döner. */
function fromDraft(d: Draft): { profile?: ApplicantProfile; error?: string } {
  const num = (text: string, label: string) => {
    const n = parseNumber(text);
    if (Number.isNaN(n)) throw new Error(`${label} bir sayı olmalı (ör. 3,25).`);
    return n;
  };
  try {
    const ales: Partial<Record<AlesType, number>> = {};
    for (const [type, label] of [["SAY", "ALES Sayısal"], ["SOZ", "ALES Sözel"], ["EA", "ALES Eşit Ağırlık"]] as const) {
      const n = num(d.ales[type], label);
      if (n !== undefined) ales[type] = n;
    }
    const gpa = num(d.gpa, "Not ortalaması");
    const raw = {
      ales,
      gpa4: d.gpaScale === "4" ? gpa : undefined,
      gpa100: d.gpaScale === "100" ? gpa : undefined,
      masterGpa4: num(d.masterGpa4, "Yüksek lisans not ortalaması"),
      languages: d.languages.filter((l) => l.score.trim()).map((l) => ({ exam: l.exam, score: num(l.score, APPLICANT_LANGUAGE_EXAMS[l.exam]) })),
      field: d.field || undefined,
    };
    const { value, issues } = check<ApplicantProfile>(APPLICANT_SCHEMA, raw);
    if (hasErrors(issues)) {
      const first = issues.find((i) => i.level === "error")!;
      return { error: `${first.path}: ${first.message}` };
    }
    const max = { IELTS: 9, TOEFL: 120, PTE: 90, YDS: 100, YOKDIL: 100 } as const;
    const tooHigh = (value?.languages ?? []).find((l) => l.score > max[l.exam]);
    if (tooHigh) return { error: `${APPLICANT_LANGUAGE_EXAMS[tooHigh.exam]} puanı en fazla ${max[tooHigh.exam]} olabilir.` };
    return { profile: value ?? {} };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export function ScoresPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  useEffect(() => {
    if (!authLoading && !user) router.replace("/giris");
  }, [authLoading, user, router]);
  const { data, error, loading } = useLoad(user ? `puanlar:${user.id}` : null, () => getMyProfile(user!.id));

  return (
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-8">
      <h1 className="text-3xl font-black text-navy md:text-4xl">Puanlarım</h1>
      <p className="mt-2 font-semibold text-navy-muted">
        Kabul tahmini bu puanlarla yapılır. Yalnızca sen görürsün; istediğin zaman değiştirebilirsin.
      </p>
      {error && (
        <p role="alert" className="mt-6 rounded-2xl bg-red-50 px-4 py-3 font-bold text-red-700">
          {error}
        </p>
      )}
      {(loading || authLoading) && <div className="mt-8 h-96 animate-pulse rounded-3xl bg-navy-soft" role="status" aria-label="Yükleniyor" />}
      {data && user && <ScoresForm userId={user.id} initial={data} />}
    </div>
  );
}

const input = "w-full rounded-2xl border-2 border-navy-soft bg-white px-4 py-3 font-bold text-navy outline-hidden focus:border-navy";

function ScoresForm({ userId, initial }: { userId: string; initial: ApplicantProfile }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const set = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setSaved(false);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { profile, error } = fromDraft(draft);
    if (error) return setError(error);
    setError("");
    setPending(true);
    try {
      await saveMyProfile(userId, profile!);
      setSaved(true);
    } catch {
      setError("Kaydedilemedi. İnternetini kontrol edip tekrar dene.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-6">
      <fieldset className="rounded-3xl border-2 border-navy-soft bg-white p-5">
        <legend className="px-2 text-lg font-black text-navy">ALES</legend>
        <p className="text-sm font-semibold text-navy-muted">Geçerli ALES puanlarını yaz. Bilmediğin puan türünü boş bırak.</p>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {(["SAY", "SOZ", "EA"] as const).map((type) => (
            <label key={type}>
              <span className="mb-1 block text-sm font-extrabold text-navy">{{ SAY: "Sayısal", SOZ: "Sözel", EA: "Eşit Ağırlık" }[type]}</span>
              <input inputMode="decimal" className={input} value={draft.ales[type]} onChange={(e) => set({ ales: { ...draft.ales, [type]: e.target.value } })} placeholder="ör. 78,5" />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="rounded-3xl border-2 border-navy-soft bg-white p-5">
        <legend className="px-2 text-lg font-black text-navy">Not ortalaması</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className="mb-1 block text-sm font-extrabold text-navy">Lisans not ortalaması</span>
            <div className="flex gap-2">
              <input inputMode="decimal" className={input} value={draft.gpa} onChange={(e) => set({ gpa: e.target.value })} placeholder={draft.gpaScale === "4" ? "ör. 3,25" : "ör. 82"} />
              <select aria-label="Not sistemi" className="rounded-2xl border-2 border-navy-soft bg-white px-2 font-bold text-navy" value={draft.gpaScale} onChange={(e) => set({ gpaScale: e.target.value as "4" | "100" })}>
                <option value="4">/ 4</option>
                <option value="100">/ 100</option>
              </select>
            </div>
          </label>
          <label>
            <span className="mb-1 block text-sm font-extrabold text-navy">Yüksek lisans ortalaması (/ 4)</span>
            <input inputMode="decimal" className={input} value={draft.masterGpa4} onChange={(e) => set({ masterGpa4: e.target.value })} placeholder="Doktora için" />
          </label>
        </div>
        <label className="mt-3 block">
          <span className="mb-1 block text-sm font-extrabold text-navy">Lisans alanın</span>
          <select className={input} value={draft.field} onChange={(e) => set({ field: e.target.value })}>
            <option value="">Seçilmedi</option>
            {entries(FIELDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset className="rounded-3xl border-2 border-navy-soft bg-white p-5">
        <legend className="px-2 text-lg font-black text-navy">Yabancı dil</legend>
        {draft.languages.length === 0 && <p className="text-sm font-semibold text-navy-muted">Henüz sınav eklemedin.</p>}
        <ul className="space-y-3">
          {draft.languages.map((l, i) => (
            <li key={i} className="flex gap-2">
              <select
                aria-label="Sınav"
                className={input}
                value={l.exam}
                onChange={(e) => set({ languages: draft.languages.map((x, j) => (j === i ? { ...x, exam: e.target.value as ApplicantLanguageExam } : x)) })}
              >
                {entries(APPLICANT_LANGUAGE_EXAMS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <input
                aria-label="Puan"
                inputMode="decimal"
                className={`${input} max-w-32`}
                value={l.score}
                onChange={(e) => set({ languages: draft.languages.map((x, j) => (j === i ? { ...x, score: e.target.value } : x)) })}
                placeholder="Puan"
              />
              <button type="button" aria-label="Sınavı kaldır" className="rounded-xl px-2 text-navy-muted hover:text-red-700" onClick={() => set({ languages: draft.languages.filter((_, j) => j !== i) })}>
                <Trash2 className="h-5 w-5" />
              </button>
            </li>
          ))}
        </ul>
        {draft.languages.length < 5 && (
          <button type="button" className="btn btn-outline btn-sm mt-3" onClick={() => set({ languages: [...draft.languages, { exam: "YDS", score: "" }] })}>
            <Plus className="h-4 w-4" /> Sınav ekle
          </button>
        )}
      </fieldset>

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
          Kaydedildi.{" "}
          <Link href="/programlar" className="underline">
            Programlara dön ve ihtimallerini gör
          </Link>
        </p>
      )}
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Bekle..." : "Kaydet"}
      </button>
    </form>
  );
}
