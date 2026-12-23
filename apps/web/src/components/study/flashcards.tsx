"use client";

import { useState } from "react";
import { meaningText, type Word } from "@lisansustu/core";
import { SessionFrame, SessionResult } from "./ui";

/** Kelime kartları: karta dokununca anlamı açılır. "Tekrar göster" denen kart, bilinene kadar sona atılır. */
export function Flashcards({
  title,
  words,
  termLang,
  onAnswer,
  onAgain,
  onExit,
}: {
  title: string;
  words: Word[];
  termLang?: string;
  onAnswer: (wordId: string, correct: boolean) => void;
  onAgain: () => void;
  onExit: () => void;
}) {
  const [queue, setQueue] = useState(words);
  const [known, setKnown] = useState(0);
  const [open, setOpen] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);

  if (queue.length === 0) {
    return (
      <SessionFrame title={title} done={words.length} total={words.length} onExit={onExit}>
        <SessionResult
          title="Kartlar bitti"
          text={`${words.length} kartın ${words.length - missed.length} tanesini ilk seferde bildin.`}
          onAgain={onAgain}
          onExit={onExit}
          exitLabel="Listeye dön"
        />
      </SessionFrame>
    );
  }

  const word = queue[0];

  function answer(correct: boolean) {
    // İlerlemeye yalnızca karta verilen ilk cevap yazılır.
    if (!missed.includes(word.id)) {
      onAnswer(word.id, correct);
      if (!correct) setMissed((m) => [...m, word.id]);
    }
    if (correct) setKnown((k) => k + 1);
    setQueue(([first, ...rest]) => (correct ? rest : [...rest, first]));
    setOpen(false);
  }

  return (
    <SessionFrame title={title} done={known} total={words.length} onExit={onExit}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={open}
        className="flex min-h-72 w-full flex-col items-center justify-center rounded-3xl border-2 border-navy-soft bg-white p-6 text-center shadow-[0_6px_0_var(--navy-soft)]"
      >
        <span lang={termLang} data-testid="soru" className="break-words text-3xl font-black text-navy md:text-4xl">
          {word.term}
        </span>
        {open ? (
          <span className="mt-5 block" role="status">
            <span className="block text-xl font-bold text-navy">{meaningText(word)}</span>
            {word.example && (
              <span lang={termLang} className="mt-4 block font-semibold text-navy-muted">
                {word.example.before}
                <strong className="font-extrabold text-navy">{word.term}</strong>
                {word.example.after}
              </span>
            )}
          </span>
        ) : (
          <span className="mt-5 font-bold text-navy-muted">Anlamı görmek için dokun</span>
        )}
      </button>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {open ? (
          <>
            <button type="button" className="btn btn-outline !px-3 text-sm" onClick={() => answer(false)}>
              Tekrar göster
            </button>
            <button type="button" className="btn btn-primary !px-3 text-sm" onClick={() => answer(true)}>
              Biliyordum
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary col-span-2" onClick={() => setOpen(true)}>
            Anlamı göster
          </button>
        )}
      </div>
    </SessionFrame>
  );
}
