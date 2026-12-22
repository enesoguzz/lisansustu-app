"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import clsx from "clsx";
import { Mascot } from "@/components/mascot";

export function SampleBadge() {
  return <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800">Örnek</span>;
}

/** Listenin ilerleme çubuğu: koyu kısım öğrenilen, açık kısım çalışılan kelimeler. */
export function ProgressBar({ learned, learning, total }: { learned: number; learning: number; total: number }) {
  return (
    <div className="flex h-3 overflow-hidden rounded-full bg-navy-soft" aria-hidden>
      <div className="bg-emerald-500 transition-[width]" style={{ width: `${(learned / total) * 100}%` }} />
      <div className="bg-navy/40 transition-[width]" style={{ width: `${(learning / total) * 100}%` }} />
    </div>
  );
}

/** Çalışma ekranının çerçevesi: kapatma düğmesi, ilerleme çubuğu ve sayaç. Açılınca sayfanın başına gelinir. */
export function SessionFrame({
  title,
  done,
  total,
  onExit,
  children,
}: {
  title: string;
  done: number;
  total: number;
  onExit: () => void;
  children: React.ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section className="mx-auto max-w-2xl px-4 pb-16 pt-5 md:pt-10">
      <h1 ref={heading} tabIndex={-1} className="sr-only">
        {title}
      </h1>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onExit} aria-label="Çalışmayı bitir" className="-ml-2 rounded-xl p-2 text-navy-muted hover:bg-navy-soft hover:text-navy">
          <X aria-hidden />
        </button>
        <div
          role="progressbar"
          aria-label="İlerleme"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          className="h-4 flex-1 overflow-hidden rounded-full bg-navy-soft"
        >
          <div className="h-full rounded-full bg-navy transition-[width] duration-300" style={{ width: `${(done / total) * 100}%` }} />
        </div>
        <span className="min-w-12 text-right text-sm font-extrabold tabular-nums text-navy-muted">
          {done}/{total}
        </span>
      </div>
      <div className="mt-6 md:mt-10">{children}</div>
    </section>
  );
}

export function SessionResult({
  title,
  text,
  onAgain,
  onExit,
  exitLabel,
  children,
}: {
  title: string;
  text: string;
  onAgain: () => void;
  onExit: () => void;
  exitLabel: string;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex flex-col items-center text-center" role="status">
        <Mascot className="h-28 w-28" />
        <h2 className="mt-4 text-3xl font-black text-navy">{title}</h2>
        <p className="mt-2 text-lg font-semibold text-navy-muted">{text}</p>
      </div>
      {children}
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <button type="button" onClick={onAgain} className="btn btn-primary">
          Yeni tur
        </button>
        <button type="button" onClick={onExit} className="btn btn-outline">
          {exitLabel}
        </button>
      </div>
    </div>
  );
}

/** Tek seçimlik düğme grubu (soru sayısı gibi). */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-extrabold text-navy">{label}</span>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={clsx(
            "min-h-10 rounded-full px-4 text-sm font-extrabold",
            o.value === value ? "bg-navy text-white" : "bg-navy-soft text-navy hover:bg-navy/15",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
