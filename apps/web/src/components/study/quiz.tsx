"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Lightbulb, X } from "lucide-react";
import clsx from "clsx";
import { SessionFrame, SessionResult } from "./ui";

export interface QuizItem {
  /** Sorunun ne istediği: "Anlamı hangisi?" */
  instruction: string;
  prompt: string;
  /** Uzun soru metinleri (cümle, problem) daha küçük yazılır. */
  long?: boolean;
  promptLang?: string;
  choices: string[];
  choicesLang?: string;
  answer: number;
  /** İstenirse açılan ipucu. */
  hint?: string;
  /** Cevaptan sonra gösterilen satırlar: çözüm ya da örnek cümle. */
  explanation: { text: string; lang?: string }[];
  /** Sonuç ekranındaki yanlışlar listesinde görünen satır. */
  review: string;
}

/**
 * Çoktan seçmeli test. Yanlış yapılan soru testin sonunda bir kez daha sorulur; puana yalnızca ilk cevap girer.
 */
export function Quiz({
  title,
  items,
  onAnswer,
  onAgain,
  onExit,
  exitLabel,
}: {
  title: string;
  items: QuizItem[];
  onAnswer?: (index: number, correct: boolean) => void;
  onAgain: () => void;
  onExit: () => void;
  exitLabel: string;
}) {
  const [queue, setQueue] = useState(() => items.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<number[]>([]);
  const next = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (picked !== null) next.current?.focus();
  }, [picked]);

  if (pos >= queue.length) {
    const right = items.length - wrong.length;
    const ratio = right / items.length;
    return (
      <SessionFrame title={title} done={queue.length} total={queue.length} onExit={onExit}>
        <SessionResult
          title={ratio === 1 ? "Hepsi doğru!" : ratio >= 0.7 ? "İyi gidiyorsun" : "Tekrar ettikçe oturur"}
          text={`${items.length} sorunun ${right} tanesini ilk seferde bildin.`}
          onAgain={onAgain}
          onExit={onExit}
          exitLabel={exitLabel}
        >
          {wrong.length > 0 && (
            <div className="mt-8 rounded-3xl border-2 border-navy-soft p-5">
              <h3 className="font-black text-navy">Bir daha bak</h3>
              <ul className="mt-3 space-y-2">
                {wrong.map((i) => (
                  <li key={i} className="font-semibold text-navy/90">
                    {items[i].review}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </SessionResult>
      </SessionFrame>
    );
  }

  const index = queue[pos];
  const item = items[index];
  const retry = pos >= items.length;
  const answered = picked !== null;
  const correct = picked === item.answer;

  function choose(choice: number) {
    if (answered) return;
    setPicked(choice);
    if (retry) return;
    const ok = choice === item.answer;
    onAnswer?.(index, ok);
    if (!ok) {
      setWrong((w) => [...w, index]);
      setQueue((q) => [...q, index]);
    }
  }

  function advance() {
    setPicked(null);
    setHint(false);
    setPos((p) => p + 1);
    window.scrollTo({ top: 0 });
  }

  return (
    <SessionFrame title={title} done={pos} total={queue.length} onExit={onExit}>
      <p className="font-extrabold text-navy-muted">{retry ? `Tekrar: ${item.instruction}` : item.instruction}</p>
      <p
        lang={item.promptLang}
        data-testid="soru"
        className={clsx("mt-2 font-black text-navy", item.long ? "text-xl leading-relaxed md:text-2xl" : "break-words text-3xl md:text-4xl")}
      >
        {item.prompt}
      </p>
      {item.hint && !answered && (
        <div className="mt-3 min-h-9">
          {hint ? (
            <p className="font-bold text-navy-muted">İpucu: {item.hint}</p>
          ) : (
            <button type="button" onClick={() => setHint(true)} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-extrabold text-navy underline">
              <Lightbulb className="h-4 w-4" aria-hidden /> İpucu göster
            </button>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-3">
        {item.choices.map((c, i) => {
          const isAnswer = answered && i === item.answer;
          const isWrong = answered && i === picked && !correct;
          return (
            <button
              key={i}
              type="button"
              lang={item.choicesLang}
              disabled={answered}
              onClick={() => choose(i)}
              className={clsx(
                "flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg font-bold transition-colors",
                isAnswer
                  ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                  : isWrong
                    ? "border-red-400 bg-red-50 text-red-800"
                    : answered
                      ? "border-navy-soft bg-white text-navy-muted"
                      : "border-navy-soft bg-white text-navy shadow-[0_3px_0_var(--navy-soft)] hover:border-navy/40 active:translate-y-0.5",
              )}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-soft text-sm font-extrabold text-navy" aria-hidden>
                {isAnswer ? <Check className="h-4 w-4" /> : isWrong ? <X className="h-4 w-4" /> : "ABCDE"[i]}
              </span>
              <span>{c}</span>
              {isAnswer && <span className="sr-only">(doğru cevap)</span>}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className={clsx("sticky bottom-3 mt-6 rounded-3xl border-2 p-4 md:p-5", correct ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50")}>
          <div role="status">
            <p className={clsx("text-lg font-black", correct ? "text-emerald-800" : "text-red-800")}>{correct ? "Doğru!" : "Olmadı"}</p>
            {item.explanation.map((e) => (
              <p key={e.text} lang={e.lang} className="mt-1 font-semibold text-navy/90">
                {e.text}
              </p>
            ))}
          </div>
          <button ref={next} type="button" onClick={advance} className="btn btn-primary mt-4 w-full">
            Devam
          </button>
        </div>
      )}
    </SessionFrame>
  );
}
