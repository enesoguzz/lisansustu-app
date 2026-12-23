"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import type { StudyExam } from "@lisansustu/core";
import { chooseExam, useChosenExam } from "@/lib/study/exam-choice";
import { EXAMS, examFor, examHref, type ExamId } from "@/lib/study/exams";

/** Sınav seçme ekranı. */
export function ExamPicker() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-10">
      <h1 className="text-3xl font-black text-navy md:text-4xl">Hangi sınava çalışıyorsun?</h1>
      <p className="mt-3 max-w-2xl text-lg font-semibold text-navy-muted">
        Seçimini hatırlarız, bir dahaki sefere doğrudan o sınavın sayfası açılır. İstediğin zaman değiştirebilirsin.
      </p>
      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {EXAMS.map((e) => (
          <li key={e.id}>
            {/* replace: geri tuşu seçim ekranına değil, önceki sayfaya döner. */}
            <Link
              href={examHref(e.id)}
              replace
              className="flex h-full items-center gap-4 rounded-3xl border-2 border-navy-soft bg-white p-5 shadow-[0_4px_0_var(--navy-soft)] transition-colors hover:border-navy/40 md:p-6"
            >
              <span className="flex-1 self-start">
                <span className="block text-2xl font-black text-navy">{e.name}</span>
                <span className="mt-1 block font-semibold text-navy-muted">{e.summary}</span>
              </span>
              <ChevronRight className="h-6 w-6 shrink-0 text-navy" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Çalışma alanının girişi: ilk gelişte sınav seçilir, sonrakilerde seçilen sınavın sayfası açılır. */
export function StudyEntry() {
  const router = useRouter();
  const chosen = useChosenExam();
  useEffect(() => {
    if (chosen) router.replace(examHref(chosen.id));
  }, [chosen, router]);
  if (chosen) return <div className="min-h-[60vh]" role="status" aria-label="Yükleniyor" />;
  return <ExamPicker />;
}

/** Açılan sınav sayfasını seçim olarak saklar; menüden doğrudan gelenler için de geçerlidir. */
export function RememberExam({ exam }: { exam: ExamId }) {
  useEffect(() => chooseExam(exam), [exam]);
  return null;
}

export function BackToExam({ content }: { content: StudyExam }) {
  const exam = examFor(content, useChosenExam());
  return (
    <Link href={examHref(exam.id)} className="inline-flex items-center gap-1.5 py-2 font-extrabold text-navy-muted hover:text-navy">
      <ArrowLeft className="h-4 w-4" aria-hidden /> {exam.name}
    </Link>
  );
}
