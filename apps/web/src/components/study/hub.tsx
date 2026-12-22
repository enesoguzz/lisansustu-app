"use client";

import Link from "next/link";
import { Calculator, ChevronRight } from "lucide-react";
import { progressStats, type StudyExam, type WordListSummary } from "@lisansustu/core";
import { useStudyProgress } from "@/lib/study/progress-store";
import { ProgressBar, SampleBadge } from "./ui";

export type HubList = WordListSummary & { wordIds: string[] };

const CARD =
  "group flex flex-col rounded-3xl border-2 border-navy-soft bg-white p-5 shadow-[0_4px_0_var(--navy-soft)] transition-colors hover:border-navy/40";

export function StudyHub({ lists }: { lists: HubList[] }) {
  const store = useStudyProgress();

  const cards = (exam: StudyExam) =>
    lists
      .filter((l) => l.exam === exam)
      .map((l) => {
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
      });

  return (
    <>
      <ExamSection id="yds" title="YDS" text="Kelime bilgisi sınavın her bölümünde işine yarar. Bir liste seç, istediğin yöntemle çalış.">
        {cards("YDS")}
      </ExamSection>
      <ExamSection id="ales" title="ALES" text="Sayısalda problem çöz, sözelde sözcük dağarcığını genişlet.">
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
        {cards("ALES")}
      </ExamSection>
    </>
  );
}

function ExamSection({ id, title, text, children }: { id: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-24">
      <h2 className="text-2xl font-black text-navy md:text-3xl">{title}</h2>
      <p className="mt-1 font-semibold text-navy-muted">{text}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}
