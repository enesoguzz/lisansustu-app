"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import clsx from "clsx";
import { makeNumericQuiz, NUMERIC_TOPICS, type NumericTopic } from "@lisansustu/core";
import { Quiz, type QuizItem } from "./quiz";
import { Segmented } from "./ui";

const TOPICS = Object.keys(NUMERIC_TOPICS) as NumericTopic[];

export function NumericPage() {
  const [selected, setSelected] = useState<NumericTopic[]>(TOPICS);
  const [count, setCount] = useState(10);
  const [session, setSession] = useState<{ key: number; items: QuizItem[] } | null>(null);

  function start() {
    const items = makeNumericQuiz(selected, count, Math.random).map((q): QuizItem => {
      const choices = q.choices.map((c) => (q.unit ? `${c} ${q.unit}` : String(c)));
      return {
        instruction: NUMERIC_TOPICS[q.topic],
        prompt: q.text,
        long: true,
        choices,
        answer: q.answer,
        explanation: q.solution.map((text) => ({ text })),
        review: `${NUMERIC_TOPICS[q.topic]}: ${q.text} Cevap: ${choices[q.answer]}`,
      };
    });
    setSession((s) => ({ key: (s?.key ?? 0) + 1, items }));
  }

  if (session) {
    return <Quiz key={session.key} title="ALES sayısal" items={session.items} onAgain={start} onExit={() => setSession(null)} exitLabel="Konulara dön" />;
  }

  const toggle = (t: NumericTopic) => setSelected((s) => (s.includes(t) ? s.filter((x) => x !== t) : TOPICS.filter((x) => x === t || s.includes(x))));

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-6 md:pt-10">
      <Link href="/calis" className="inline-flex items-center gap-1.5 py-2 font-extrabold text-navy-muted hover:text-navy">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Çalışma alanı
      </Link>
      <h1 className="mt-2 text-3xl font-black text-navy md:text-4xl">Sayısal: problemler</h1>
      <p className="mt-2 text-lg font-semibold text-navy-muted">
        Sorular her turda yeni sayılarla hazırlanır. Cevabın ardından çözümü adım adım görürsün.
      </p>
      <fieldset className="mt-8">
        <legend className="text-xl font-black text-navy">Konular</legend>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TOPICS.map((t) => (
            <label
              key={t}
              className={clsx(
                "flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-2 px-3 text-center font-extrabold has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
                selected.includes(t) ? "border-navy bg-navy text-white" : "border-navy-soft bg-white text-navy hover:border-navy/40",
              )}
            >
              <input type="checkbox" className="sr-only" checked={selected.includes(t)} onChange={() => toggle(t)} />
              {NUMERIC_TOPICS[t]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-6">
        <Segmented
          label="Soru sayısı"
          value={count}
          onChange={setCount}
          options={[5, 10, 20].map((n) => ({ value: n, label: String(n) }))}
        />
      </div>
      <button type="button" className="btn btn-primary mt-8 w-full sm:w-auto" onClick={start} disabled={selected.length === 0}>
        {selected.length === 0 ? "En az bir konu seç" : "Başla"}
      </button>
    </div>
  );
}
