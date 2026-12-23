"use client";

import Link from "next/link";
import { Calculator, ChevronRight } from "lucide-react";
import { progressStats, type WordListSummary } from "@lisansustu/core";
import { useStudyProgress } from "@/lib/study/progress-store";
import { ProgressBar, SampleBadge } from "./ui";

export type HubList = WordListSummary & { wordIds: string[] };

const CARD =
  "group flex flex-col rounded-3xl border-2 border-navy-soft bg-white p-5 shadow-[0_4px_0_var(--navy-soft)] transition-colors hover:border-navy/40";

/** Bir sınavın alıştırmaları: varsa sayısal problemler, ardından kelime listeleri. */
export function StudyHub({ lists, numeric }: { lists: HubList[]; numeric: boolean }) {
  const store = useStudyProgress();
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {numeric && (
        <Link href="/calis/sayisal" className={CARD}>
          <span className="flex items-start justify-between gap-3">
            <span className="text-xl font-black text-navy">Sayısal: problemler</span>
            <Calculator className="h-7 w-7 shrink-0 text-navy" aria-hidden />
          </span>
          <span className="mb-5 mt-1 font-semibold text-navy-muted">Yüzde, oran, yaş, işçi, hız, karışım ve daha fazlası; adım adım çözümüyle.</span>
          <span className="mt-auto flex items-center justify-between text-sm font-bold text-navy-muted">
            Her turda yeni sorular
            <ChevronRight className="h-5 w-5 text-navy" aria-hidden />
          </span>
        </Link>
      )}
      {lists.map((l) => {
        const stats = progressStats(l.wordIds, store?.lists[l.id] ?? {}, store?.now ?? 0);
        return (
          <Link key={l.id} href={`/calis/${l.id}`} className={CARD}>
            <span className="flex items-start justify-between gap-3">
              <span className="text-xl font-black text-navy">{l.name}</span>
              {l.sample && <SampleBadge />}
            </span>
            <span className="mb-5 mt-1 font-semibold text-navy-muted">{l.description}</span>
            <span className="mt-auto block">
              <ProgressBar learned={stats.learned} learning={stats.learning} total={stats.total} />
              <span className="mt-2 flex items-center justify-between text-sm font-bold text-navy-muted">
                {stats.due > 0 ? `${stats.due} kelimenin tekrar zamanı` : `${l.wordCount} kelime · ${stats.learned} öğrenildi`}
                <ChevronRight className="h-5 w-5 text-navy" aria-hidden />
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
