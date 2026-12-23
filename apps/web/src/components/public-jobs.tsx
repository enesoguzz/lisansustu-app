"use client";

import Image from "next/image";
import { useId, useMemo, useState } from "react";
import { CircleCheck, ExternalLink, Landmark, Search } from "lucide-react";
import {
  EDUCATION_LEVELS,
  JOB_FIELDS,
  describeEducation,
  describeScoreRules,
  entries,
  formatDate,
  isUpcomingJob,
  isValidScore,
  matchPublicJob,
  shortJobTitle,
  toIstanbulInput,
  type Candidate,
  type CandidateScore,
  type JobMatch,
  type PublicJob,
} from "@lisansustu/core";
import { parseNumber, showNumber } from "@/components/catalog/format";
import { compareText, searchable } from "@/lib/admin/format";
import { useLoad } from "@/lib/admin/use-load";
import { loadCandidate, saveCandidate } from "@/lib/public-jobs/candidate";
import { listPublicJobs } from "@/lib/public-jobs/data";

const SOURCE = "https://kariyerkapisi.gov.tr/isealim";
const SELECT = "w-full rounded-xl border-2 border-navy-soft bg-white px-3 py-2.5 font-bold text-navy";

/** Kariyer Kapısı'nın RSS yayınındaki ilanlar. Logo, başlık ve kart düzeni yayının Tasarım Kılavuzu'na uyar. */
export function PublicJobsPage() {
  const { data, error, loading, reload } = useLoad("kamu-ilanlari", listPublicJobs);
  const problem = error || data?.error;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8">
      <Image src="/kariyer-kapisi.png" alt="Kariyer Kapısı" width={529} height={75} className="h-auto w-44 md:w-52" />
      <h1 className="mt-4 text-3xl font-black text-navy md:text-4xl">Kamu İşe Alım İlanları</h1>
      <p className="mt-2 max-w-3xl font-semibold text-navy-muted">
        İlanlar{" "}
        <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
          Kariyer Kapısı
        </a>
        &apos;nın yayınından alınır ve yaklaşık saatte bir yenilenir. Bu site Kariyer Kapısı&apos;nın resmî sitesi değildir. Şartlar ve son
        başvuru tarihleri çoğunlukla ilan özetlerinden elle girilir; başvurmadan önce ilanın resmî sayfasından doğrula.
      </p>
      {problem && (
        <div role="alert" className="mt-6 rounded-2xl bg-red-50 px-4 py-3 font-bold text-red-700">
          {problem}{" "}
          <button className="underline" onClick={reload}>
            Tekrar dene
          </button>
        </div>
      )}
      {loading && <div className="mt-8 h-96 animate-pulse rounded-3xl bg-navy-soft" role="status" aria-label="Yükleniyor" />}
      {data?.jobs && <JobList jobs={data.jobs} />}
    </div>
  );
}

function JobList({ jobs }: { jobs: PublicJob[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [institution, setInstitution] = useState("");
  const [candidate, setCandidate] = useState<Candidate>(loadCandidate);
  const [showUnfit, setShowUnfit] = useState(false);
  const updateCandidate = (next: Candidate) => {
    setCandidate(next);
    saveCandidate(next);
  };
  const options = (pick: (j: PublicJob) => string) => [...new Set(jobs.map(pick).filter(Boolean))].sort(compareText);

  const { shown, unfit } = useMemo(() => {
    const q = searchable(query.trim());
    const found = jobs.filter(
      (j) => (!category || j.category === category) && (!institution || j.institution === institution) && (!q || searchable(`${j.institution} ${j.title} ${j.category}`).includes(q)),
    );
    const rows = found.map((job) => ({ job, match: matchPublicJob(job, candidate) }));
    const fit = rows.filter((r) => r.match.status !== "uymuyor");
    // Alanı ilanda geçenler, sonra şartları karşılananlar başa alınır; eşitlerin sırası değişmez.
    const rank = ({ match }: { match: JobMatch }) => (match.fieldMatch ? 2 : 0) + (match.status === "uygun" ? 1 : 0);
    const ordered = fit.sort((a, b) => rank(b) - rank(a));
    const out = rows.filter((r) => r.match.status === "uymuyor");
    return { shown: showUnfit ? [...ordered, ...out] : ordered, unfit: out.length };
  }, [jobs, query, category, institution, candidate, showUnfit]);

  if (!jobs.length) {
    return <p className="mt-10 rounded-3xl border-2 border-dashed border-navy-soft p-10 text-center font-bold text-navy-muted">Kariyer Kapısı&apos;nda şu an güncel ilan yok.</p>;
  }

  return (
    <section aria-label="Kamu ilanları" className="mt-6">
      <CandidateForm value={candidate} onChange={updateCandidate} />
      <div className="mt-5 grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
        <label className="relative">
          <span className="sr-only">Ara</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kurum ya da ilan ara"
            className="w-full rounded-xl border-2 border-navy-soft bg-white py-2.5 pl-10 pr-4 font-semibold text-navy outline-hidden focus:border-navy"
          />
        </label>
        <select aria-label="İlan türü" value={category} onChange={(e) => setCategory(e.target.value)} className={SELECT}>
          <option value="">Bütün ilan türleri</option>
          {options((j) => j.category).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select aria-label="Kurum" value={institution} onChange={(e) => setInstitution(e.target.value)} className={SELECT}>
          <option value="">Bütün kurumlar</option>
          {options((j) => j.institution).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <p className="mt-4 text-sm font-bold text-navy-muted" role="status">
        {shown.length} ilan
      </p>
      {unfit > 0 && (
        <p className="mt-1 text-sm font-semibold text-navy-muted">
          Bilgilerine uymayan {unfit} ilan {showUnfit ? "en sonda gösteriliyor" : "gizlendi"}.{" "}
          <button type="button" className="font-extrabold underline" onClick={() => setShowUnfit((v) => !v)}>
            {showUnfit ? "Gizle" : "Yine de göster"}
          </button>
        </p>
      )}
      {shown.length === 0 && <p className="mt-4 rounded-3xl border-2 border-dashed border-navy-soft p-10 text-center font-bold text-navy-muted">Bu aramaya uyan ilan yok.</p>}
      <ul className="mt-3 grid gap-3 lg:grid-cols-2">
        {shown.map(({ job, match }) => (
          <li key={job.id} className={match.status === "uymuyor" ? "opacity-60" : undefined}>
            <JobCard job={job} match={match} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const FIELD_LABEL = "mb-1 block text-xs font-extrabold uppercase tracking-wide text-navy-muted";

/** Aday bilgileri; ilanların girilmiş şartlarıyla karşılaştırılır. */
function CandidateForm({ value, onChange }: { value: Candidate; onChange: (next: Candidate) => void }) {
  // Temizlenince puan kutularındaki yazı da silinsin diye kutular yeniden kurulur.
  const [formKey, setFormKey] = useState(0);
  const set = <K extends keyof Candidate>(key: K, v: Candidate[K]) => onChange({ ...value, [key]: v });
  return (
    <fieldset className="min-w-0 rounded-3xl bg-navy-soft p-4 md:p-5">
      <legend className="sr-only">Bilgilerin</legend>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-black text-navy">Sana uygun ilanları bul</h2>
        <button
          type="button"
          onClick={() => {
            onChange({});
            setFormKey((k) => k + 1);
          }}
          className="text-sm font-extrabold text-navy-muted underline"
        >
          Temizle
        </button>
      </div>
      <div key={formKey} className="mt-3 grid items-start gap-3 md:grid-cols-2 lg:grid-cols-4">
        <label>
          <span className={FIELD_LABEL}>Öğrenim durumun</span>
          <select value={value.education ?? ""} onChange={(e) => set("education", (e.target.value || undefined) as Candidate["education"])} className={SELECT}>
            <option value="">Seç</option>
            {entries(EDUCATION_LEVELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={FIELD_LABEL}>Alanın ya da mesleğin</span>
          <select value={value.field ?? ""} onChange={(e) => set("field", (e.target.value || undefined) as Candidate["field"])} className={SELECT}>
            <option value="">Seç</option>
            {entries(JOB_FIELDS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <ScoreField label="KPSS puanın" none="KPSS puanım yok" value={value.kpss} onChange={(v) => set("kpss", v)} />
        <ScoreField label="Yabancı dil puanın" none="Yabancı dil puanım yok" value={value.language} onChange={(v) => set("language", v)} />
      </div>
      <p className="mt-3 text-sm font-semibold text-navy-muted">
        Şartı henüz girilmemiş ilanlar gizlenmez. KPSS için öğrenim düzeyine uygun puanını, yabancı dil için YDS ya da dengi puanını yaz. Yaş ve bölüm şartlarına bakılmaz.
        Bilgilerin yalnızca bu cihazda saklanır.
      </p>
    </fieldset>
  );
}

function ScoreField({ label, none, value, onChange }: { label: string; none: string; value: CandidateScore | undefined; onChange: (next: CandidateScore | undefined) => void }) {
  const [text, setText] = useState(typeof value === "number" ? showNumber(value) : "");
  const id = useId();
  const typed = parseNumber(text);
  const invalid = value !== "yok" && typed !== undefined && !isValidScore(typed);
  const scoreOf = (t: string) => {
    const score = parseNumber(t);
    return isValidScore(score) ? score : undefined;
  };
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder="Örnek: 72,5"
        value={value === "yok" ? "" : text}
        disabled={value === "yok"}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-hata` : undefined}
        onChange={(e) => {
          setText(e.target.value);
          onChange(scoreOf(e.target.value));
        }}
        className={`${SELECT} disabled:opacity-50`}
      />
      {invalid && (
        <p id={`${id}-hata`} className="mt-1 text-sm font-bold text-red-700">
          0 ile 100 arasında bir puan yaz.
        </p>
      )}
      <label className="mt-1.5 flex items-center gap-2 text-sm font-bold text-navy">
        <input type="checkbox" checked={value === "yok"} onChange={(e) => onChange(e.target.checked ? "yok" : scoreOf(text))} className="h-4 w-4" />
        {none}
      </label>
    </div>
  );
}

function JobCard({ job, match }: { job: PublicJob; match: JobMatch }) {
  const { requirements } = job;
  const conditions = [
    ["Öğrenim", describeEducation(requirements)],
    ["KPSS", describeScoreRules(requirements, "kpss")],
    ["Yabancı dil", describeScoreRules(requirements, "language")],
    ["Son başvuru", requirements?.deadline ? formatDeadline(requirements.deadline) : "Henüz girilmedi, ilana bak"],
  ];
  const good = [match.fieldMatch && "Alanın ilanda geçiyor", match.status === "uygun" && "Girdiğin bilgiler şartlara uyuyor"].filter(Boolean);
  return (
    <a
      href={job.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-full gap-4 rounded-3xl border-2 border-navy-soft bg-white p-4 shadow-[0_4px_0_var(--navy-soft)] transition-transform hover:-translate-y-0.5 md:p-5"
    >
      <JobLogo src={job.logo} />
      <div className="flex min-w-0 flex-1 flex-col">
        {match.status === "uymuyor" ? (
          <p className="mb-1.5 text-xs font-extrabold text-red-700">{match.reason}</p>
        ) : (
          good.length > 0 && (
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
              <CircleCheck className="h-4 w-4 shrink-0" aria-hidden /> {good.join(" · ")}
            </p>
          )
        )}
        <h2 className="break-words font-extrabold leading-tight text-navy">{job.institution || "Kurum adı ilanda"}</h2>
        <p className="mt-1.5 break-words leading-snug text-navy">{shortJobTitle(job.title)}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-2xl bg-navy-soft/50 px-3 py-2.5 text-sm text-navy">
          {conditions.map(([name, text]) => (
            <div key={name} className="col-span-2 grid grid-cols-subgrid">
              <dt className="font-extrabold">{name}</dt>
              <dd className="min-w-0 font-semibold">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs font-semibold text-navy-muted">{[job.category, "Kaynak: Kariyer Kapısı"].filter(Boolean).join(" · ")}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-3 text-sm font-extrabold">
          <span className={isUpcomingJob(job) ? "text-amber-700" : "text-navy-muted"}>
            {job.startsAt && `${isUpcomingJob(job) ? "Başvuru başlayacak" : "Başvuru başladı"}: ${formatDate(toIstanbulInput(job.startsAt))}`}
          </span>
          <span className="flex items-center gap-1.5 text-navy">
            Resmî ilanı aç <ExternalLink className="h-4 w-4" aria-hidden />
          </span>
        </div>
      </div>
    </a>
  );
}

/** "2026-12-23T13:00" → "23 Aralık 2026 13.00"; saat girilmediyse yalnızca gün. */
function formatDeadline(deadline: string): string {
  const time = deadline.slice(11).replace(":", ".");
  return [formatDate(deadline), time].filter(Boolean).join(" ");
}

function JobLogo({ src }: { src: string | null }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="flex h-14 w-14 shrink-0 items-center justify-center">
      {src && !broken ? (
        <Image src={src} alt="" width={56} height={56} onError={() => setBroken(true)} className="max-h-14 w-14 object-contain" />
      ) : (
        <Landmark className="h-8 w-8 text-navy-muted" aria-hidden />
      )}
    </span>
  );
}
