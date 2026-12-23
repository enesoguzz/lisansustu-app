import Link from "next/link";
import { summarize } from "@lisansustu/core";
import { WORD_LISTS } from "@lisansustu/core/word-lists";
import { findExam, type ExamId } from "@/lib/study/exams";
import { RememberExam } from "./exam-choice";
import { StudyHub } from "./hub";

export function ExamPage({ id }: { id: ExamId }) {
  const exam = findExam(id)!;
  const lists = WORD_LISTS.filter((l) => l.exam === exam.lists).map((l) => ({ ...summarize(l), wordIds: l.words.map((w) => w.id) }));
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10">
      <RememberExam exam={id} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h1 className="text-3xl font-black text-navy md:text-4xl">{exam.name}</h1>
        <Link href="/calis/sec" className="py-2 font-extrabold text-navy underline">
          Sınavı değiştir
        </Link>
      </div>
      <p className="mt-3 max-w-2xl text-lg font-semibold text-navy-muted">{exam.lead}</p>
      <dl className="mt-5 flex flex-wrap gap-3">
        {exam.facts.map((f) => (
          <div key={f.label} className="rounded-2xl bg-navy-soft px-4 py-2.5">
            <dt className="text-sm font-bold text-navy-muted">{f.label}</dt>
            <dd className="font-extrabold text-navy">{f.value}</dd>
          </div>
        ))}
      </dl>
      <StudyHub lists={lists} numeric={exam.numeric} />
      <p className="mt-10 font-semibold text-navy-muted">
        Sınavın yapısını ve 8 haftalık planı{" "}
        <Link href={exam.guide} className="font-extrabold text-navy underline">
          Sınav Hazırlık
        </Link>{" "}
        sayfasında bulursun.
      </p>
    </div>
  );
}
