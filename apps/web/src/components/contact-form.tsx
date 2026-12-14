"use client";

import { useState } from "react";
import { isValidEmail, normalizeEmail } from "@lisansustu/core";
import { useAuth } from "@/components/auth/auth-provider";
import { sendFeedback } from "@/lib/catalog/data";

export function ContactForm() {
  const { user } = useAuth();
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const input = "w-full rounded-2xl border-2 border-navy-soft bg-white px-4 py-3 font-semibold text-navy outline-hidden focus:border-navy";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const message = String(form.get("message") ?? "").trim();
    const email = user?.email ?? normalizeEmail(String(form.get("email") ?? ""));
    if (message.length < 5) return setError("Mesajını yaz (en az 5 karakter).");
    if (message.length > 4000) return setError("Mesaj en fazla 4000 karakter olabilir.");
    if (!user && email && !isValidEmail(email)) return setError("E-posta adresini kontrol et ya da boş bırak.");
    setError("");
    setPending(true);
    try {
      await sendFeedback({ email: email || null, message, page: null });
      setSent(true);
    } catch {
      setError("Gönderilemedi. İnternetini kontrol edip tekrar dene.");
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-4 font-bold text-emerald-800">
        Mesajın bize ulaştı, teşekkürler!
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {!user && (
        <label className="block">
          <span className="mb-1 block text-sm font-extrabold text-navy">E-posta (cevap istersen)</span>
          <input name="email" type="email" autoComplete="email" className={input} />
        </label>
      )}
      <label className="block">
        <span className="mb-1 block text-sm font-extrabold text-navy">Mesajın</span>
        <textarea name="message" rows={6} maxLength={4000} className={input} placeholder="Hata, öneri ya da soru..." />
      </label>
      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Bekle..." : "Gönder"}
      </button>
    </form>
  );
}
