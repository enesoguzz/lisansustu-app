"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Layers, ListChecks, PencilLine, Shuffle, type LucideIcon } from "lucide-react";
import {
  makeMixedQuiz,
  makeQuestion,
  matchingSet,
  meaningText,
  pickWords,
  progressStats,
  shuffle,
  LEARNED_BOX,
  type QuizQuestion,
  type Word,
  type WordList,
} from "@lisansustu/core";
import { listProgress, recordAnswer, resetList, useStudyProgress } from "@/lib/study/progress-store";
import { Flashcards } from "./flashcards";
import { Matching } from "./matching";
import { Quiz, type QuizItem } from "./quiz";
import { ProgressBar, SampleBadge, Segmented } from "./ui";

type Activity = "kart" | "test" | "bosluk" | "esle";

/** Başlamış bir tur. `key` her turda değişir; ekran sıfırdan kurulur. */
type Session = { key: number } & (
  | { activity: "kart"; words: Word[] }
  | { activity: "test" | "bosluk"; questions: QuizQuestion[]; items: QuizItem[] }
  | { activity: "esle"; terms: Word[]; meanings: Word[] }
);

const MATCH_COUNT = 6;

const ACTIVITIES: { id: Activity; icon: LucideIcon; title: string; text: string }[] = [
  { id: "kart", icon: Layers, title: "Kelime kartları", text: "Kelimeyi gör, anlamını hatırla, kartı çevir." },
  { id: "test", icon: ListChecks, title: "Test", text: "Beş şıklı sorular; yanlışların sonda tekrar gelir." },
  { id: "bosluk", icon: PencilLine, title: "Boşluk doldurma", text: "Cümleye uyan kelimeyi seç, sınavdaki gibi." },
  { id: "esle", icon: Shuffle, title: "Eşleştirme", text: `${MATCH_COUNT} kelimeyi anlamlarıyla eşle.` },
];

function toItem(q: QuizQuestion, termLang: string | undefined): QuizItem {
  const { word, kind, choices, answer } = q;
  const meaning = meaningText(word);
  const example = word.example && { text: `${word.example.before}${word.term}${word.example.after}`, lang: termLang };
  const explanation = [{ text: `${word.term}: ${meaning}` }, ...(example ? [example] : [])];
  const review = `${word.term}: ${meaning}`;
  if (kind === "anlam") return { instruction: "Anlamı hangisi?", prompt: word.term, promptLang: termLang, choices, answer, explanation, review };
  if (kind === "kelime")
    return { instruction: "Bu anlama gelen kelime hangisi?", prompt: meaning, choices, choicesLang: termLang, answer, explanation, review };
  return {
    instruction: "Boşluğa hangisi gelmeli?",
    prompt: `${word.example?.before}_____${word.example?.after}`,
    long: true,
    promptLang: termLang,
    choices,
    choicesLang: termLang,
    answer,
    hint: meaning,
    explanation,
    review,
  };
}

export function ListPage({ list }: { list: WordList }) {
  const [session, setSession] = useState<Session | null>(null);
  const [count, setCount] = useState(10);
  const [confirmReset, setConfirmReset] = useState(false);
  const store = useStudyProgress();
  const progress = store?.lists[list.id] ?? {};
  const stats = progressStats(list.words.map((w) => w.id), progress, store?.now ?? 0);
  const termLang = list.exam === "YDS" ? "en" : undefined;
  const withExample = list.words.filter((w) => w.example);

  function start(activity: Activity) {
    const rng = Math.random;
    const key = (session?.key ?? 0) + 1;
    const choose = (words: Word[], n: number) => pickWords(words, listProgress(list.id), n, Date.now(), rng);
    if (activity === "kart") return setSession({ key, activity, words: choose(list.words, count) });
    if (activity === "esle") {
      // Önce sıradaki kelimeler; anlamı çakışan olursa yerine listeden başka kelime girer.
      const first = choose(list.words, MATCH_COUNT);
      const set = matchingSet([...first, ...shuffle(rng, list.words.filter((w) => !first.includes(w)))], MATCH_COUNT);
      return setSession({ key, activity, terms: shuffle(rng, set), meanings: shuffle(rng, set) });
    }
    const questions =
      activity === "test"
        ? makeMixedQuiz(choose(list.words, count), list.words, rng)
        : choose(withExample, count).map((w) => makeQuestion(w, list.words, "bosluk", rng));
    setSession({ key, activity, questions, items: questions.map((q) => toItem(q, termLang)) });
  }

  const record = (wordId: string, correct: boolean) => recordAnswer(list.id, wordId, correct);

  if (session) {
    const common = { title: list.name, onAgain: () => start(session.activity), onExit: () => setSession(null) };
    if (session.activity === "kart") return <Flashcards key={session.key} {...common} words={session.words} termLang={termLang} onAnswer={record} />;
    if (session.activity === "esle")
      return <Matching key={session.key} {...common} terms={session.terms} meanings={session.meanings} termLang={termLang} onAnswer={record} />;
    return (
      <Quiz
        key={session.key}
        {...common}
        items={session.items}
        exitLabel="Listeye dön"
        onAnswer={(i, correct) => record(session.questions[i].word.id, correct)}
      />
    );
  }

  const started = stats.learned + stats.learning > 0;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-6 md:pt-10">
      <Link href="/calis" className="inline-flex items-center gap-1.5 py-2 font-extrabold text-navy-muted hover:text-navy">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Çalışma alanı
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-black text-navy md:text-4xl">{list.name}</h1>
        {list.sample && <SampleBadge />}
      </div>
      <p className="mt-2 text-lg font-semibold text-navy-muted">{list.description}</p>

      <div className="mt-6">
        <ProgressBar learned={stats.learned} learning={stats.learning} total={stats.total} />
        <p className="mt-2 text-sm font-bold text-navy-muted">
          {stats.total} kelime · {stats.learned} öğrenildi · {stats.learning} çalışılıyor
          {stats.due > 0 && ` · ${stats.due} kelimenin tekrar zamanı geldi`}
        </p>
      </div>

      <div className="mt-8">
        <Segmented
          label="Tur uzunluğu"
          value={count}
          onChange={setCount}
          options={[
            { value: 10, label: "10" },
            { value: 20, label: "20" },
            { value: list.words.length, label: "Tümü" },
          ]}
        />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {ACTIVITIES.filter((a) => a.id !== "bosluk" || withExample.length > 0).map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => start(a.id)}
            className="flex items-start gap-4 rounded-3xl border-2 border-navy-soft bg-white p-5 text-left shadow-[0_4px_0_var(--navy-soft)] transition-colors hover:border-navy/40 active:translate-y-0.5"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy text-white">
              <a.icon className="h-6 w-6" aria-hidden />
            </span>
            <span>
              <span className="block text-xl font-black text-navy">{a.title}</span>
              <span className="mt-1 block font-semibold text-navy-muted">{a.text}</span>
            </span>
          </button>
        ))}
      </div>

      <h2 className="mt-12 text-2xl font-black text-navy">Kelimeler</h2>
      <ul className="mt-4 divide-y-2 divide-navy-soft rounded-3xl border-2 border-navy-soft">
        {list.words.map((w) => {
          const box = progress[w.id]?.box;
          return (
            <li key={w.id} className="flex items-center gap-3 px-4 py-3 md:px-5">
              <div className="min-w-0 flex-1 md:grid md:grid-cols-2 md:gap-4">
                <p lang={termLang} className="break-words font-extrabold text-navy">
                  {w.term}
                </p>
                <p className="font-semibold text-navy-muted">{meaningText(w)}</p>
              </div>
              {box !== undefined && (
                <span
                  className={
                    box >= LEARNED_BOX
                      ? "shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800"
                      : "shrink-0 rounded-full bg-navy-soft px-2.5 py-1 text-xs font-extrabold text-navy"
                  }
                >
                  {box >= LEARNED_BOX ? "Öğrenildi" : box === 0 ? "Tekrar" : "Çalışılıyor"}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm font-semibold text-navy-muted">
        Bir kelime, farklı günlerde üç kez doğru bilinince öğrenilmiş sayılır. İlerlemen yalnızca bu cihazda saklanır.
      </p>
      {started &&
        (confirmReset ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="font-bold text-navy">Bu listedeki ilerlemen silinsin mi?</span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                resetList(list.id);
                setConfirmReset(false);
              }}
            >
              Sil
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirmReset(false)}>
              Vazgeç
            </button>
          </div>
        ) : (
          <button type="button" className="mt-4 text-sm font-extrabold text-navy underline" onClick={() => setConfirmReset(true)}>
            İlerlemeyi sıfırla
          </button>
        ))}
    </div>
  );
}
