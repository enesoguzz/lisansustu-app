"use client";

import { useState } from "react";
import { formatDate, formatDateTime } from "@lisansustu/core";
import {
  deleteInvite,
  deleteSampleData,
  errorMessage,
  getClosedBeta,
  insertInvite,
  listCallOverviews,
  listFeedback,
  listInvites,
  markFeedback,
  setClosedBeta,
  updateInvite,
  type InviteCode,
} from "@/lib/admin/data";
import { useLoad } from "@/lib/admin/use-load";
import { Badge, ConfirmButton, Empty, Loading, Notice, PageTitle, Panel } from "./ui";

const CODE_RE = /^[A-Z0-9]+(-[A-Z0-9]+)*$/;

/** Karışması kolay harfler (0/O, 1/I) olmadan rastgele kod: "DAVET-7KQ4MX" */
function randomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `DAVET-${Array.from(bytes, (b) => chars[b % chars.length]).join("")}`;
}

function inviteState(invite: InviteCode, now: number): { label: string; tone: "ok" | "warn" | "neutral" } {
  if (!invite.active) return { label: "Kapalı", tone: "neutral" };
  if (invite.expires_at && Date.parse(invite.expires_at) < now) return { label: "Süresi doldu", tone: "warn" };
  if (invite.max_uses !== null && invite.used_count >= invite.max_uses) return { label: "Hakkı doldu", tone: "warn" };
  return { label: "Geçerli", tone: "ok" };
}

export function InvitesPage() {
  const { data, error, loading, reload } = useLoad("davetler", async () => {
    const [invites, closed, calls, feedback] = await Promise.all([listInvites(), getClosedBeta(), listCallOverviews(), listFeedback()]);
    return { invites, closed, sampleCalls: calls.filter((c) => c.sample), feedback };
  });
  const [now] = useState(() => Date.now());
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function act(run: () => Promise<unknown>, ok: string) {
    setMessage(null);
    try {
      await run();
      setMessage({ tone: "ok", text: ok });
      reload();
    } catch (e) {
      setMessage({ tone: "error", text: errorMessage(e, "Bu kod zaten var.") });
    }
  }

  return (
    <>
      <PageTitle title="Kapalı deneme" subtitle="Davet kodları, sitenin kime açık olduğu ve örnek veriler." />
      {error && <Notice tone="error">{error}</Notice>}
      {loading && <Loading />}
      {message && (
        <div className="mb-4">
          <Notice tone={message.tone}>{message.text}</Notice>
        </div>
      )}
      {data && (
        <div className="space-y-6">
          <Panel title="Site kime açık?">
            <p className="font-semibold text-navy">
              {data.closed
                ? "Kapalı deneme açık: ilanları yalnızca davet koduyla katılan üyeler ve yöneticiler görüyor."
                : "Site herkese açık: ilanları giriş yapmayan ziyaretçiler de görüyor."}
            </p>
            <div className="mt-4">
              {data.closed ? (
                <ConfirmButton
                  label="Siteyi herkese aç"
                  question="İlanlar herkese görünecek. Emin misin?"
                  confirmLabel="Herkese aç"
                  onConfirm={() => act(() => setClosedBeta(false), "Site herkese açıldı.")}
                />
              ) : (
                <ConfirmButton
                  label="Kapalı denemeye geri dön"
                  question="İlanları yalnızca davetliler görecek. Emin misin?"
                  confirmLabel="Davetlilere kapat"
                  onConfirm={() => act(() => setClosedBeta(true), "Kapalı deneme yeniden açıldı.")}
                />
              )}
            </div>
          </Panel>

          <Panel title="Davet kodları">
            <NewInvite onCreate={(row) => act(() => insertInvite(row), `${row.code} kodu oluşturuldu.`)} />
            {data.invites.length === 0 ? (
              <div className="mt-4">
                <Empty>Henüz davet kodu yok.</Empty>
              </div>
            ) : (
              <ul className="mt-4 divide-y-2 divide-navy-soft">
                {data.invites.map((invite) => {
                  const state = inviteState(invite, now);
                  return (
                    <li key={invite.code} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <code className="rounded-lg bg-navy-soft px-2 py-0.5 font-black tracking-wider text-navy">{invite.code}</code>
                          <Badge tone={state.tone}>{state.label}</Badge>
                        </span>
                        <span className="mt-1 block text-sm font-semibold text-navy-muted">
                          {invite.used_count} kullanım{invite.max_uses !== null ? ` / ${invite.max_uses}` : " (sınırsız)"}
                          {invite.expires_at ? ` · ${formatDateTime(invite.expires_at)} tarihine kadar` : ""}
                          {invite.note ? ` · ${invite.note}` : ""} · {formatDate(invite.created_at.slice(0, 10))}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => act(() => updateInvite(invite.code, { active: !invite.active }), invite.active ? `${invite.code} kapatıldı.` : `${invite.code} açıldı.`)}
                        >
                          {invite.active ? "Kapat" : "Aç"}
                        </button>
                        <ConfirmButton
                          label="Sil"
                          danger
                          quiet
                          question="Kod silinsin mi? Kodla katılmış üyelerin erişimi sürer."
                          confirmLabel="Sil"
                          onConfirm={() => act(() => deleteInvite(invite.code), `${invite.code} silindi.`)}
                        />
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title={`Geri bildirimler${data.feedback.some((f) => !f.handled) ? ` (${data.feedback.filter((f) => !f.handled).length} yeni)` : ""}`}>
            {data.feedback.length === 0 ? (
              <Empty>Henüz mesaj yok. İletişim sayfasından gelen mesajlar burada görünür.</Empty>
            ) : (
              <ul className="divide-y-2 divide-navy-soft">
                {data.feedback.map((f) => (
                  <li key={f.id} className={f.handled ? "py-3 opacity-60" : "py-3"}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-navy-muted">
                      <span>
                        {formatDateTime(f.created_at)}
                        {f.email ? ` · ${f.email}` : ""}
                      </span>
                      <button type="button" className="text-xs font-extrabold underline" onClick={() => act(() => markFeedback(f.id, !f.handled), f.handled ? "Yeni olarak işaretlendi." : "İlgilenildi olarak işaretlendi.")}>
                        {f.handled ? "Yeni olarak işaretle" : "İlgilenildi"}
                      </button>
                    </div>
                    <p className="mt-1 whitespace-pre-line font-semibold text-navy">{f.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Örnek veriler">
            {data.sampleCalls.length === 0 ? (
              <p className="font-semibold text-navy-muted">Sitede örnek veri yok. Gerçek ilanları “Dosyadan içe aktar” ya da “Üniversiteler” sekmesinden girebilirsin.</p>
            ) : (
              <>
                <p className="font-semibold text-navy">
                  {data.sampleCalls.length} örnek dönem ilanı var ({data.sampleCalls.reduce((n, c) => n + c.listing_count, 0)} ilan). Gerçek ilanları girdikten sonra hepsini tek seferde silebilirsin.
                  Elle girdiğin gerçek kayıtlara dokunulmaz.
                </p>
                <div className="mt-4">
                  <ConfirmButton
                    label="Örnek verileri sil"
                    danger
                    question="Bütün örnek ilanlar silinecek. Geri alınamaz."
                    confirmLabel="Hepsini sil"
                    onConfirm={() => act(deleteSampleData, "Örnek veriler silindi.")}
                  />
                </div>
              </>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

function NewInvite({ onCreate }: { onCreate: (row: { code: string; note: string | null; max_uses: number | null; expires_at: string | null }) => Promise<void> }) {
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [days, setDays] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const input = "w-full rounded-xl border-2 border-navy-soft bg-white px-3 py-2 font-bold text-navy outline-hidden focus:border-navy";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = (code.trim() || randomCode()).toUpperCase();
    if (!CODE_RE.test(value) || value.length < 4 || value.length > 40) return setError("Kod 4-40 karakter olmalı; yalnızca harf (Türkçe karakter olmadan), rakam ve tire.");
    const uses = maxUses.trim() ? Number(maxUses) : null;
    if (uses !== null && (!Number.isInteger(uses) || uses < 1)) return setError("Kullanım sınırı 1 ya da daha büyük bir tam sayı olmalı.");
    const d = days.trim() ? Number(days) : null;
    if (d !== null && (!Number.isInteger(d) || d < 1)) return setError("Geçerlilik süresi gün olarak yazılmalı.");
    setError("");
    setPending(true);
    await onCreate({ code: value, note: note.trim() || null, max_uses: uses, expires_at: d ? new Date(Date.now() + d * 86400000).toISOString() : null });
    setPending(false);
    setCode("");
    setNote("");
    setMaxUses("");
    setDays("");
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-3 rounded-2xl bg-navy-soft/50 p-4 md:grid-cols-[1.2fr_1.5fr_0.8fr_0.8fr_auto] md:items-end">
      <label>
        <span className="mb-1 block text-xs font-extrabold text-navy">Kod</span>
        <input className={`${input} uppercase`} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Boşsa rastgele" maxLength={40} />
      </label>
      <label>
        <span className="mb-1 block text-xs font-extrabold text-navy">Not</span>
        <input className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Kime verildi" maxLength={200} />
      </label>
      <label>
        <span className="mb-1 block text-xs font-extrabold text-navy">Kullanım sınırı</span>
        <input className={input} inputMode="numeric" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} placeholder="Sınırsız" />
      </label>
      <label>
        <span className="mb-1 block text-xs font-extrabold text-navy">Geçerlilik (gün)</span>
        <input className={input} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} placeholder="Süresiz" />
      </label>
      <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
        {pending ? "Bekle..." : "Kod oluştur"}
      </button>
      {error && (
        <p role="alert" className="text-sm font-bold text-red-700 md:col-span-5">
          {error}
        </p>
      )}
    </form>
  );
}
