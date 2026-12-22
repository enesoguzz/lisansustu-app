"use client";

import { useState } from "react";
import clsx from "clsx";
import { meaningText, type Word } from "@lisansustu/core";
import { SessionFrame, SessionResult } from "./ui";

type Side = "term" | "meaning";

/** Eşleştirme: soldaki kelimeyi sağdaki anlamıyla eşle. */
export function Matching({
  title,
  terms,
  meanings,
  termLang,
  onAnswer,
  onAgain,
  onExit,
}: {
  title: string;
  /** Aynı kelimeler, iki farklı sırada. */
  terms: Word[];
  meanings: Word[];
  termLang?: string;
  onAnswer: (wordId: string, correct: boolean) => void;
  onAgain: () => void;
  onExit: () => void;
}) {
  const [selected, setSelected] = useState<{ side: Side; id: string } | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [clash, setClash] = useState<{ term: string; meaning: string } | null>(null);

  function tap(side: Side, id: string) {
    setClash(null);
    if (!selected || selected.side === side) {
      setSelected(selected?.id === id ? null : { side, id });
      return;
    }
    const term = side === "term" ? id : selected.id;
    const meaning = side === "meaning" ? id : selected.id;
    setSelected(null);
    if (term === meaning) {
      setMatched((m) => [...m, term]);
      if (!missed.includes(term)) onAnswer(term, true);
      return;
    }
    setClash({ term, meaning });
    if (!missed.includes(term)) {
      onAnswer(term, false);
      setMissed((m) => [...m, term]);
    }
  }

  if (matched.length === terms.length) {
    return (
      <SessionFrame title={title} done={terms.length} total={terms.length} onExit={onExit}>
        <SessionResult
          title="Hepsini eşleştirdin"
          text={missed.length ? `${missed.length} kelimede takıldın; onları daha sık soracağız.` : "Hiç yanlış yapmadın."}
          onAgain={onAgain}
          onExit={onExit}
          exitLabel="Listeye dön"
        />
      </SessionFrame>
    );
  }

  const tile = (side: Side, w: Word) => {
    const done = matched.includes(w.id);
    const active = selected?.side === side && selected.id === w.id;
    const wrong = clash?.[side] === w.id;
    return (
      <button
        key={w.id}
        type="button"
        lang={side === "term" ? termLang : undefined}
        disabled={done}
        aria-pressed={active}
        onClick={() => tap(side, w.id)}
        className={clsx(
          "min-h-16 min-w-0 rounded-2xl border-2 px-2 py-2 text-sm font-bold [overflow-wrap:anywhere] md:text-base",
          done
            ? "border-emerald-200 bg-emerald-50 text-emerald-800 opacity-60"
            : active
              ? "border-navy bg-navy text-white"
              : wrong
                ? "border-red-400 bg-red-50 text-red-800"
                : "border-navy-soft bg-white text-navy shadow-[0_3px_0_var(--navy-soft)] hover:border-navy/40",
        )}
      >
        {side === "term" ? w.term : meaningText(w)}
      </button>
    );
  };

  return (
    <SessionFrame title={title} done={matched.length} total={terms.length} onExit={onExit}>
      <p className="font-extrabold text-navy-muted">Kelimeyi anlamıyla eşleştir</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="grid auto-rows-fr gap-3" role="group" aria-label="Kelimeler">
          {terms.map((w) => tile("term", w))}
        </div>
        <div className="grid auto-rows-fr gap-3" role="group" aria-label="Anlamlar">
          {meanings.map((w) => tile("meaning", w))}
        </div>
      </div>
      <p role="status" className="mt-4 min-h-6 text-center font-bold text-red-700">
        {clash ? "Bu ikisi eş değil, tekrar dene." : ""}
      </p>
    </SessionFrame>
  );
}
