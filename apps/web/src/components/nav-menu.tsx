"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import clsx from "clsx";
import { NAV, type NavGroup } from "@/lib/site";

const TOP_ITEM = "whitespace-nowrap font-bold text-navy-muted transition-colors hover:text-navy";
const MOBILE_ITEM = "rounded-xl px-3 py-3 text-left text-lg font-bold text-navy hover:bg-navy-soft";

export function DesktopNav() {
  return NAV.map((entry) =>
    "items" in entry ? (
      <Dropdown key={entry.label} group={entry} />
    ) : (
      <Link key={entry.href} href={entry.href} className={TOP_ITEM}>
        {entry.label}
      </Link>
    ),
  );
}

/** Fareyle üzerine gelince, dokunma ve klavyede ise basınca açılan alt liste. */
function Dropdown({ group }: { group: NavGroup }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hovered = useRef(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (root.current?.contains(document.activeElement)) button.current?.focus();
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const onHover = (e: React.PointerEvent, inside: boolean) => {
    if (e.pointerType !== "mouse") return;
    hovered.current = inside;
    setOpen(inside);
  };

  return (
    <div
      ref={root}
      className="relative"
      onPointerEnter={(e) => onHover(e, true)}
      onPointerLeave={(e) => onHover(e, false)}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        // Fare zaten açtıysa tıklama listeyi geri kapatmasın.
        onClick={() => setOpen((v) => hovered.current || !v)}
        className={clsx(TOP_ITEM, "flex items-center gap-1 py-2", open && "text-navy")}
      >
        {group.label}
        <ChevronDown className={clsx("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {/* Üstteki boşluk dolgudur: fare başlıktan listeye geçerken liste kapanmaz. */}
      <div id={panelId} hidden={!open} className="absolute -left-4 top-full w-72 pt-2">
        <ul className="rounded-2xl border-2 border-navy-soft bg-white p-2 shadow-[0_4px_0_var(--navy-soft)]">
          {group.items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-navy-soft">
                <span className="block font-extrabold text-navy">{item.label}</span>
                {item.hint && <span className="block text-sm font-semibold text-navy-muted">{item.hint}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function MobileNav({ onNavigate }: { onNavigate: () => void }) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const baseId = useId();

  return NAV.map((entry, i) => {
    if (!("items" in entry)) {
      return (
        <Link key={entry.href} href={entry.href} onClick={onNavigate} className={MOBILE_ITEM}>
          {entry.label}
        </Link>
      );
    }
    const open = openGroup === entry.label;
    const panelId = `${baseId}-${i}`;
    return (
      <div key={entry.label}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpenGroup(open ? null : entry.label)}
          className={clsx(MOBILE_ITEM, "flex w-full items-center justify-between")}
        >
          {entry.label}
          <ChevronDown className={clsx("h-5 w-5 transition-transform", open && "rotate-180")} aria-hidden />
        </button>
        <ul id={panelId} hidden={!open} className="mb-1 ml-3 border-l-2 border-navy-soft pl-2">
          {entry.items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={onNavigate} className="block rounded-xl px-3 py-2.5 hover:bg-navy-soft">
                <span className="block font-extrabold text-navy">{item.label}</span>
                {item.hint && <span className="block text-sm font-semibold text-navy-muted">{item.hint}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  });
}
