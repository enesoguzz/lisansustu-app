"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check as CheckIcon, CircleHelp, ExternalLink, X } from "lucide-react";
import clsx from "clsx";
import {
  ALES_SUBSTITUTES,
  ALES_TYPES,
  CURRENCIES,
  DEGREES,
  DEGREE_SHORT,
  FEE_UNITS,
  FIELDS,
  LANGUAGE_EXAMS,
  MODES,
  TEACHING_LANGUAGES,
  formatDate,
  formatDateTime,
  formatNumber,
  hasScores,
  termLabel,
  withUniversityRules,
  type ApplicantProfile,
  type CheckStatus,
  type ListingDetails,
  type Prediction,
} from "@lisansustu/core";
import { useAuth } from "@/components/auth/auth-provider";
import { useLoad } from "@/lib/admin/use-load";
import { getListingOverview, getMyProfile, listRules, listSiblings, type ListingOverview } from "@/lib/catalog/data";
import { BAND_STYLE, ChancePill, DEADLINE_STYLE, deadlineText, predictFor } from "./format";
import { scoreChips } from "./score-summary";

export function ListingDetail({ id }: { id: string }) {
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(`ilan:${id}:${user?.id ?? ""}`, async () => {
    const listing = await getListingOverview(id);
    if (!listing) return null;
    const [rules, siblings, profile] = await Promise.all([listRules(), listSiblings(listing.program_id, listing.id), user ? getMyProfile(user.id) : Promise.resolve(null)]);
    return { listing, rules: rules.filter((r) => r.university_id === listing.university_id), siblings, profile };
  });

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-6">
      <Link href="/programlar" className="inline-flex items-center gap-1.5 text-sm font-extrabold text-navy-muted hover:text-navy">
        <ArrowLeft className="h-4 w-4" /> Bütün programlar
      </Link>
      {error && (
        <div role="alert" className="mt-6 rounded-2xl bg-red-50 px-4 py-3 font-bold text-red-700">
          {error}{" "}
          <button className="underline" onClick={reload}>
            Tekrar dene
          </button>
        </div>
      )}
      {loading && <div className="mt-6 h-96 animate-pulse rounded-3xl bg-navy-soft" role="status" aria-label="Yükleniyor" />}
      {data === null && (
        <section className="py-20 text-center">
          <h1 className="text-3xl font-black text-navy">İlan bulunamadı</h1>
          <p className="mt-3 font-semibold text-navy-muted">Bu ilan kaldırılmış ya da adres yanlış olabilir.</p>
          <Link href="/programlar" className="btn btn-primary mt-8">
            Programlara dön
          </Link>
        </section>
      )}
      {data && <Detail {...data} />}
    </div>
  );
}

function Detail({ listing: l, rules, siblings, profile }: { listing: ListingOverview; rules: Awaited<ReturnType<typeof listRules>>; siblings: ListingOverview[]; profile: ApplicantProfile | null }) {
  const [now] = useState(() => new Date());
  const details = withUniversityRules(l.details, rules, l.degree, l.institute);
  const prediction = predictFor(l, profile, rules);
  const deadline = deadlineText(l.application_start, l.application_end, now);

  return (
    <article className="mt-4">
      {l.sample && (
        <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800 ring-2 ring-amber-200">
          Örnek veri: bu ilan kapalı deneme için uydurulmuştur, gerçek değildir.
        </p>
      )}
      <header>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg bg-navy px-2 py-0.5 text-xs font-extrabold text-white">{DEGREES[l.degree]}</span>
          <span className="rounded-lg bg-navy-soft px-2 py-0.5 text-xs font-extrabold text-navy">{TEACHING_LANGUAGES[l.language]}</span>
          {l.mode !== "orgun" && <span className="rounded-lg bg-navy-soft px-2 py-0.5 text-xs font-extrabold text-navy">{MODES[l.mode]}</span>}
          {l.field && <span className="rounded-lg bg-navy-soft px-2 py-0.5 text-xs font-extrabold text-navy">{FIELDS[l.field]}</span>}
        </div>
        <h1 className="mt-3 text-3xl font-black leading-tight text-navy md:text-4xl">{l.program_name}</h1>
        <p className="mt-1 text-lg font-bold text-navy-muted">
          {l.university_name}
          {l.institute ? ` · ${l.institute}` : ""}
          {l.city ? ` · ${l.city}` : ""}
        </p>
        <p className="mt-1 text-sm font-bold text-navy-muted">{termLabel(l.academic_year, l.semester)}</p>
      </header>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_20rem]">
        <div className="order-2 space-y-6 md:order-1">
          <Requirements details={details} />
          <Evaluation details={details} />
          <Documents details={details} />
          <Extra details={details} listing={l} />
        </div>
        <aside className="order-1 space-y-4 md:order-2">
          <PredictionCard prediction={prediction} profile={profile} />
          <section className="rounded-3xl border-2 border-navy-soft bg-white p-5">
            <h2 className="font-black text-navy">Başvuru</h2>
            <p className={clsx("mt-2 font-extrabold", DEADLINE_STYLE[deadline.tone])}>{l.accepting ? deadline.text : "Bu dönem öğrenci almıyor"}</p>
            <dl className="mt-3 space-y-1 text-sm">
              {l.application_start && <Row k="Başlangıç" v={formatDateTime(l.application_start)} />}
              {l.application_end && <Row k="Son başvuru" v={formatDateTime(l.application_end)} />}
              {l.quota_total !== null && <Row k="Kontenjan" v={formatNumber(l.quota_total)} />}
            </dl>
            {l.timeline.length > 0 && (
              <ol className="mt-4 space-y-2 border-l-2 border-navy-soft pl-4 text-sm">
                {l.timeline.map((t, i) => (
                  <li key={i}>
                    <span className="block font-extrabold text-navy">{t.label}</span>
                    <span className="font-semibold text-navy-muted">
                      {[t.date && formatDate(t.date), t.endDate && `– ${formatDate(t.endDate)}`, t.time].filter(Boolean).join(" ")}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {l.apply_url && (
              <a href={l.apply_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5 w-full">
                Başvuru sayfası <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </section>
          {siblings.length > 0 && (
            <section className="rounded-3xl border-2 border-navy-soft bg-white p-5">
              <h2 className="font-black text-navy">Bu programın diğer ilanları</h2>
              <ul className="mt-3 space-y-2">
                {siblings.map((s) => (
                  <li key={s.id}>
                    <Link href={`/programlar/${s.id}`} className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 font-bold text-navy hover:bg-navy-soft">
                      {DEGREE_SHORT[s.degree]}
                      <ChancePill prediction={predictFor(s, profile, rules)} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </article>
  );
}

const STATUS_ICON: Record<CheckStatus, React.ReactNode> = {
  ok: <CheckIcon className="h-4 w-4 text-emerald-600" aria-label="Sağlıyor" />,
  fail: <X className="h-4 w-4 text-rose-600" aria-label="Sağlamıyor" />,
  unknown: <CircleHelp className="h-4 w-4 text-amber-600" aria-label="Bilinmiyor" />,
};

function PredictionCard({ prediction, profile }: { prediction: Prediction; profile: ApplicantProfile | null }) {
  const { user } = useAuth();
  const { band, chance, checks, assumptions, score, cutoff, cutoffSource } = prediction;
  return (
    <section className={clsx("rounded-3xl p-5 ring-2", BAND_STYLE[band])} aria-label="Kabul tahmini">
      <h2 className="text-sm font-extrabold uppercase tracking-wide">Kabul tahmini</h2>
      {chance !== null ? (
        <p className="mt-1 text-5xl font-black">%{chance}</p>
      ) : (
        <p className="mt-1 text-2xl font-black">{band === "sartlar-saglanmiyor" ? "Şartları sağlamıyorsun" : band === "alim-yok" ? "Bu dönem alım yok" : "Hesaplanamadı"}</p>
      )}
      {chance !== null && (
        <p className="mt-1 text-sm font-bold">
          {band === "yuksek" ? "Yüksek ihtimal" : band === "orta" ? "Orta ihtimal" : "Düşük ihtimal"}. Tahmini puanın {formatNumber(score!, 1)}, {cutoffSource === "ilan" ? "geçen dönemin taban puanı" : "tahmini taban puan"}{" "}
          {formatNumber(cutoff!, 1)}.
        </p>
      )}
      {!user ? null : !hasScores(profile) ? (
        <p className="mt-2 text-sm font-bold">
          Puanlarını girersen şartları sağlayıp sağlamadığını ve ihtimalini hesaplarız.{" "}
          <Link href="/puanlarim" className="underline">
            Puanlarımı gir
          </Link>
        </p>
      ) : (
        <p className="mt-2 text-xs font-bold opacity-80">
          {scoreChips(profile!).join(" · ")} ·{" "}
          <Link href="/puanlarim" className="underline">
            Düzenle
          </Link>
        </p>
      )}
      {checks.length > 0 && (
        <ul className="mt-4 space-y-2 rounded-2xl bg-white/70 p-3 text-sm text-navy">
          {checks.map((c) => (
            <li key={c.key} className="flex gap-2">
              <span className="mt-0.5 shrink-0">{STATUS_ICON[c.status]}</span>
              <span>
                <span className="font-extrabold">{c.label}: </span>
                <span className="font-semibold">{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {assumptions.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs font-semibold opacity-80">
          {assumptions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs font-semibold opacity-70">Tahmindir, kesinlik belirtmez. Kesin şartlar için ilanın kendisine bak.</p>
    </section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border-2 border-navy-soft bg-white p-5">
      <h2 className="text-lg font-black text-navy">{title}</h2>
      <div className="mt-3 space-y-3 text-navy">{children}</div>
    </section>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="font-bold text-navy-muted">{k}</dt>
      <dd className="text-right font-extrabold text-navy">{v}</dd>
    </div>
  );
}

function Note({ children }: { children?: string }) {
  if (!children) return null;
  return <p className="whitespace-pre-line text-sm font-semibold text-navy-muted">{children}</p>;
}

function Requirements({ details: d }: { details: ListingDetails }) {
  const ales = d.ales;
  const gpa = d.gpa;
  const lang = d.language;
  return (
    <Section title="Başvuru şartları">
      <div>
        <h3 className="font-extrabold">ALES</h3>
        {!ales ? (
          <p className="text-sm font-semibold text-navy-muted">İlanda yazmıyor.</p>
        ) : !ales.required ? (
          <p className="text-sm font-semibold">İstenmiyor.</p>
        ) : (
          <ul className="mt-1 space-y-1 text-sm font-semibold">
            {(ales.options ?? []).map((o) => (
              <li key={o.type}>
                {ALES_TYPES[o.type]}: en az <strong>{formatNumber(o.min)}</strong>
              </li>
            ))}
            {ales.min !== undefined && !ales.options?.length && (
              <li>
                Programın puan türünde en az <strong>{formatNumber(ales.min)}</strong>
              </li>
            )}
            {(ales.variants ?? []).map((v, i) => (
              <li key={i}>
                {v.when}: {v.options.map((o) => `${ALES_TYPES[o.type]} ${formatNumber(o.min)}`).join(" ya da ")}
              </li>
            ))}
            {(ales.substitutes ?? []).map((s, i) => (
              <li key={`s${i}`}>
                ALES yerine {s.name ?? ALES_SUBSTITUTES[s.exam]}
                {s.section ? ` ${s.section}` : ""}
                {s.min !== undefined ? ` en az ${formatNumber(s.min)}` : ""}
              </li>
            ))}
          </ul>
        )}
        <Note>{ales?.note}</Note>
      </div>
      <div>
        <h3 className="font-extrabold">Not ortalaması</h3>
        {!gpa ? (
          <p className="text-sm font-semibold text-navy-muted">İlanda yazmıyor.</p>
        ) : (
          <ul className="mt-1 space-y-1 text-sm font-semibold">
            {gpa.min4 !== undefined && <li>Lisans: en az <strong>{formatNumber(gpa.min4, 2)}</strong> / 4</li>}
            {gpa.min100 !== undefined && <li>Lisans: en az <strong>{formatNumber(gpa.min100)}</strong> / 100</li>}
            {gpa.masterMin4 !== undefined && <li>Yüksek lisans: en az <strong>{formatNumber(gpa.masterMin4, 2)}</strong> / 4</li>}
            {gpa.masterMin100 !== undefined && <li>Yüksek lisans: en az <strong>{formatNumber(gpa.masterMin100)}</strong> / 100</li>}
            {(gpa.variants ?? []).map((v, i) => (
              <li key={i}>
                {v.when}: {v.min4 !== undefined ? formatNumber(v.min4, 2) : `${formatNumber(v.min100 ?? 0)}/100`}
              </li>
            ))}
          </ul>
        )}
        <Note>{gpa?.note}</Note>
      </div>
      <div>
        <h3 className="font-extrabold">Yabancı dil</h3>
        {!lang ? (
          <p className="text-sm font-semibold text-navy-muted">İlanda yazmıyor.</p>
        ) : !lang.required ? (
          <p className="text-sm font-semibold">İstenmiyor.</p>
        ) : (
          (lang.rules ?? []).map((rule, i) => (
            <div key={i} className="mt-1 text-sm">
              <p className="font-bold">{rule.label} (biri yeterli)</p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {rule.options.map((o, j) => (
                  <li key={j} className="rounded-full bg-navy-soft px-3 py-1 font-extrabold">
                    {(o.exam === "KURUM" || o.exam === "DIGER") && o.name ? o.name : LANGUAGE_EXAMS[o.exam]}
                    {o.min !== undefined ? ` ${formatNumber(o.min)}` : o.grade ? ` ${o.grade}` : ""}
                  </li>
                ))}
              </ul>
              <Note>{rule.note}</Note>
            </div>
          ))
        )}
        <Note>{lang?.note}</Note>
      </div>
      {d.background && (d.background.text || d.background.fields?.length || d.background.anyField) && (
        <div>
          <h3 className="font-extrabold">Alan ve ön koşullar</h3>
          {d.background.anyField && <p className="text-sm font-semibold">Her lisans alanından başvurulabilir.</p>}
          {d.background.fields?.length ? <p className="text-sm font-semibold">Kabul edilen alanlar: {d.background.fields.join(", ")}</p> : null}
          <Note>{d.background.text}</Note>
        </div>
      )}
    </Section>
  );
}

function Evaluation({ details: d }: { details: ListingDetails }) {
  const e = d.evaluation;
  const exam = d.exam;
  if (!e && !exam) return null;
  return (
    <Section title="Değerlendirme">
      {e?.weights?.length ? (
        <ul className="space-y-2">
          {e.weights.map((w) => (
            <li key={w.item}>
              <div className="flex justify-between text-sm font-extrabold">
                <span>{w.item}</span>
                <span>%{formatNumber(w.percent)}</span>
              </div>
              <div className="mt-1 h-2.5 rounded-full bg-navy-soft">
                <div className="h-2.5 rounded-full bg-navy" style={{ width: `${Math.min(100, w.percent)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <dl className="space-y-1 text-sm">
        {e?.passMark !== undefined && <Row k="Başarı notu" v={`${formatNumber(e.passMark)} / 100`} />}
        {e?.lastCutoff !== undefined && <Row k="Geçen dönemin taban puanı" v={`${formatNumber(e.lastCutoff)} / 100`} />}
        {exam?.written?.date && <Row k="Yazılı sınav" v={[formatDate(exam.written.date), exam.written.time].filter(Boolean).join(" ")} />}
        {exam?.interview?.date && <Row k="Mülakat" v={[formatDate(exam.interview.date), exam.interview.time].filter(Boolean).join(" ")} />}
      </dl>
      {exam?.interview?.place && <Note>{`Mülakat yeri: ${exam.interview.place}`}</Note>}
      <Note>{e?.note}</Note>
      <Note>{exam?.note}</Note>
    </Section>
  );
}

function Documents({ details: d }: { details: ListingDetails }) {
  if (!d.documents?.length) return null;
  return (
    <Section title="İstenen belgeler">
      <ul className="space-y-2">
        {d.documents.map((doc, i) => (
          <li key={i} className="flex gap-2 text-sm">
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-navy-muted" />
            <span>
              <span className="font-extrabold">
                {doc.label}
                {doc.count ? ` (${doc.count} adet)` : ""}
              </span>
              {doc.detail && <span className="block font-semibold text-navy-muted">{doc.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Extra({ details: d, listing: l }: { details: ListingDetails; listing: ListingOverview }) {
  const fee = d.fee;
  const contact = d.contact;
  const hasAny = fee || d.prep || contact || d.notes || l.call_notes || l.program_url || l.source_url;
  if (!hasAny) return null;
  return (
    <Section title="Diğer bilgiler">
      {fee && (
        <div>
          <h3 className="font-extrabold">Ücret</h3>
          <p className="text-sm font-semibold">
            {fee.amount !== undefined ? `${formatNumber(fee.amount)} ${CURRENCIES[fee.currency ?? "TRY"]}${fee.unit ? ` (${FEE_UNITS[fee.unit]})` : ""}` : ""}
          </p>
          <Note>{fee.note}</Note>
        </div>
      )}
      {d.prep && (
        <div>
          <h3 className="font-extrabold">Bilimsel hazırlık</h3>
          <Note>{d.prep}</Note>
        </div>
      )}
      {d.notes && (
        <div>
          <h3 className="font-extrabold">Notlar</h3>
          <Note>{d.notes}</Note>
        </div>
      )}
      {l.call_notes && (
        <div>
          <h3 className="font-extrabold">Dönem ilanının genel notları</h3>
          <Note>{l.call_notes}</Note>
        </div>
      )}
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-extrabold">
        {l.program_url && <ExtLink href={l.program_url}>Program sayfası</ExtLink>}
        {contact?.url && contact.url !== l.program_url && <ExtLink href={contact.url}>Web sitesi</ExtLink>}
        {contact?.email && <ExtLink href={`mailto:${contact.email}`}>{contact.email}</ExtLink>}
        {contact?.phone && <li className="text-navy">{contact.phone}</li>}
        {l.source_url && <ExtLink href={l.source_url}>İlanın kaynağı</ExtLink>}
      </ul>
    </Section>
  );
}

function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-navy underline">
        {children} <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </li>
  );
}
