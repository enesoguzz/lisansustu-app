"use client";

import Link from "next/link";
import clsx from "clsx";
import { APPLICANT_LANGUAGE_EXAMS, FIELDS, formatNumber, hasScores, type AlesType, type ApplicantProfile } from "@lisansustu/core";
import { useAuth } from "@/components/auth/auth-provider";

const ALES_ABBR: Record<AlesType, string> = { SAY: "SAY", SOZ: "SÖZ", EA: "EA" };

/** Kısa puan listesi: "ALES SAY 82 · Not ort. 3,10 · YDS 70" */
export function scoreChips(profile: ApplicantProfile): string[] {
  const chips: string[] = [];
  for (const [type, score] of Object.entries(profile.ales ?? {}) as [AlesType, number][]) chips.push(`ALES ${ALES_ABBR[type]} ${formatNumber(score)}`);
  if (profile.gpa4 !== undefined) chips.push(`Not ort. ${formatNumber(profile.gpa4, 2)}`);
  else if (profile.gpa100 !== undefined) chips.push(`Not ort. ${formatNumber(profile.gpa100)}/100`);
  if (profile.masterGpa4 !== undefined) chips.push(`YL ort. ${formatNumber(profile.masterGpa4, 2)}`);
  for (const l of profile.languages ?? []) chips.push(`${APPLICANT_LANGUAGE_EXAMS[l.exam]} ${formatNumber(l.score)}`);
  if (profile.field) chips.push(FIELDS[profile.field]);
  return chips;
}

export function ScoreSummary({ profile, className }: { profile: ApplicantProfile | null; className?: string }) {
  const { user } = useAuth();
  if (!user) return null;
  if (!hasScores(profile)) {
    return (
      <div className={clsx("flex flex-col gap-3 rounded-3xl bg-navy p-5 text-white sm:flex-row sm:items-center", className)}>
        <div className="flex-1">
          <p className="text-lg font-black">Kabul ihtimalini görmek için puanlarını gir</p>
          <p className="text-sm font-semibold text-white/75">ALES, not ortalaması ve dil puanınla her ilan için şartları ve ihtimali hesaplayalım.</p>
        </div>
        <Link href="/puanlarim" className="btn bg-white text-navy shadow-[0_4px_0_rgba(255,255,255,0.4)]">
          Puanlarımı gir
        </Link>
      </div>
    );
  }
  return (
    <div className={clsx("flex flex-wrap items-center gap-2 rounded-3xl border-2 border-navy-soft bg-white px-4 py-3", className)}>
      <span className="text-sm font-extrabold text-navy-muted">Puanların:</span>
      {scoreChips(profile!).map((chip) => (
        <span key={chip} className="rounded-full bg-navy-soft px-3 py-1 text-sm font-extrabold text-navy">
          {chip}
        </span>
      ))}
      <Link href="/puanlarim" className="ml-auto text-sm font-extrabold text-navy underline">
        Düzenle
      </Link>
    </div>
  );
}
