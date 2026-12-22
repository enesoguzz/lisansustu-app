"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Mascot } from "@/components/mascot";
import { isClosedBeta, redeemInvite } from "@/lib/catalog/data";
import { NOT_READY_MESSAGE, SUPABASE_CONFIGURED } from "@/lib/supabase/config";

/**
 * Kapalı deneme kapısı: ilanları yalnızca davetli üyeler ve yöneticiler görür.
 * Bu yalnızca görünümdür; veriyi asıl koruyan veritabanındaki erişim kurallarıdır (has_access).
 * `membersOnly`: site herkese açılsa da sayfayı yalnızca davetli üyeler görür.
 */
export function AccessGate({ children, membersOnly = false }: { children: React.ReactNode; membersOnly?: boolean }) {
  const { user, roleLoading, betaMember } = useAuth();
  const [closed, setClosed] = useState<boolean | null>(SUPABASE_CONFIGURED ? null : true);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) return;
    let cancelled = false;
    isClosedBeta().then((value) => {
      if (!cancelled) setClosed(value);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!SUPABASE_CONFIGURED) return <GateCard title="Site hazırlanıyor" text={NOT_READY_MESSAGE} />;
  if (closed === null || roleLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="h-72 animate-pulse rounded-3xl bg-navy-soft" role="status" aria-label="Yükleniyor" />
      </div>
    );
  }
  if ((!closed && !membersOnly) || betaMember) return <>{children}</>;
  if (!user) {
    return (
      <GateCard
        title="Kapalı deneme sürümündeyiz"
        text="İlanları ve kabul tahminini şimdilik davet kodu olan üyeler görebiliyor. Davet kodun varsa hesap oluştururken yaz."
      >
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/kayit" className="btn btn-primary">
            Davet kodum var
          </Link>
          <Link href="/giris" className="btn btn-outline">
            Giriş yap
          </Link>
        </div>
      </GateCard>
    );
  }
  return <InviteForm />;
}

function GateCard({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <Mascot className="h-28 w-28" />
      <h1 className="mt-6 text-3xl font-black text-navy md:text-4xl">{title}</h1>
      <p className="mt-3 text-lg font-semibold text-navy-muted">{text}</p>
      {children}
    </section>
  );
}

/** Giriş yapmış ama henüz davet kodu kullanmamış üye (Google ile gelenler ya da kodu kayıtta yazmayanlar). */
export function InviteForm() {
  const { refreshRole } = useAuth();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "").trim();
    if (!code) return setError("Davet kodunu yaz.");
    setError("");
    setPending(true);
    try {
      if (await redeemInvite(code)) refreshRole();
      else setError("Bu kod geçerli değil ya da kullanım hakkı dolmuş.");
    } catch {
      setError("Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.");
    } finally {
      setPending(false);
    }
  }

  return (
    <GateCard title="Davet kodunu gir" text="Kapalı deneme sürümündeyiz. İlanları görmek için sana verilen davet kodunu yaz.">
      <form onSubmit={submit} className="mt-8 flex w-full max-w-sm flex-col gap-3" noValidate>
        <label className="text-left">
          <span className="mb-1.5 block text-sm font-extrabold text-navy">Davet kodu</span>
          <input
            name="code"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={40}
            className="w-full rounded-2xl border-2 border-navy-soft px-4 py-3 text-center font-extrabold uppercase tracking-widest text-navy outline-hidden focus:border-navy"
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Bekle..." : "Katıl"}
        </button>
      </form>
    </GateCard>
  );
}
