"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { CircleCheck, ExternalLink, Landmark, Search } from "lucide-react";
import {
  EDUCATION_LEVELS,
  JOB_FIELDS,
  entries,
  formatDate,
  hasCandidateInfo,
  isUpcomingJob,
  matchPublicJob,
  shortJobTitle,
  toIstanbulInput,
  type Candidate,
  type PublicJob,
} from "@lisansustu/core";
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
        &apos;nın yayınından alınır ve yaklaşık saatte bir yenilenir. Bu site Kariyer Kapısı&apos;nın resmî sitesi değildir. Şartlar, son başvuru tarihi ve
        başvuru için ilanın resmî sayfasını aç.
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
    const fit = rows.filter((r) => r.match !== "uymuyor");
    // Alanı ilanda geçenler başa alınır; kalanların sırası değişmez.
    const ordered = [...fit.filter((r) => r.match === "uygun"), ...fit.filter((r) => r.match !== "uygun")];
    const out = rows.filter((r) => r.match === "uymuyor");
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
          <li key={job.id} className={match === "uymuyor" ? "opacity-60" : undefined}>
            <JobCard job={job} fieldMatch={match === "uygun"} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Aday bilgileri. Yayında yalnızca başlık ve ilan türü olduğundan bunlardan anlaşılabilecek kadarı sorulur. */
function CandidateForm({ value, onChange }: { value: Candidate; onChange: (next: Candidate) => void }) {
  const set = (key: keyof Candidate, v: string) => onChange({ ...value, [key]: v || undefined } as Candidate);
  const field = "mb-1 block text-xs font-extrabold uppercase tracking-wide text-navy-muted";
  return (
    <fieldset className="min-w-0 rounded-3xl bg-navy-soft p-4 md:p-5">
      <legend className="sr-only">Bilgilerin</legend>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-black text-navy">Sana uygun ilanları bul</h2>
        {hasCandidateInfo(value) && (
          <button type="button" onClick={() => onChange({})} className="text-sm font-extrabold text-navy-muted underline">
            Temizle
          </button>
        )}
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <label>
          <span className={field}>Öğrenim durumun</span>
          <select value={value.education ?? ""} onChange={(e) => set("education", e.target.value)} className={SELECT}>
            <option value="">Seç</option>
            {entries(EDUCATION_LEVELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={field}>Alanın ya da mesleğin</span>
          <select value={value.field ?? ""} onChange={(e) => set("field", e.target.value)} className={SELECT}>
            <option value="">Seç</option>
            {entries(JOB_FIELDS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={field}>KPSS puanın var mı?</span>
          <select value={value.kpss ?? ""} onChange={(e) => set("kpss", e.target.value)} className={SELECT}>
            <option value="">Seç</option>
            <option value="var">Var</option>
            <option value="yok">Yok</option>
          </select>
        </label>
      </div>
      <p className="mt-3 text-sm font-semibold text-navy-muted">
        Eşleştirme ilanın başlığına ve türüne bakar. Taban puan, yaş ve bölüm gibi şartları ilanın resmî sayfasında kontrol et. Bilgilerin yalnızca bu cihazda saklanır.
      </p>
    </fieldset>
  );
}

function JobCard({ job, fieldMatch }: { job: PublicJob; fieldMatch: boolean }) {
  return (
    <a
      href={job.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-full gap-4 rounded-3xl border-2 border-navy-soft bg-white p-4 shadow-[0_4px_0_var(--navy-soft)] transition-transform hover:-translate-y-0.5 md:p-5"
    >
      <JobLogo src={job.logo} />
      <div className="flex min-w-0 flex-1 flex-col">
        {fieldMatch && (
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
            <CircleCheck className="h-4 w-4" aria-hidden /> Alanın ilanda geçiyor
          </p>
        )}
        <h2 className="break-words font-extrabold leading-tight text-navy">{job.institution || "Kurum adı ilanda"}</h2>
        <p className="mt-1.5 break-words leading-snug text-navy">{shortJobTitle(job.title)}</p>
        <p className="mt-2 text-xs font-semibold text-navy-muted">{[job.category, "Kaynak: Kariyer Kapısı"].filter(Boolean).join(" · ")}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-3 text-sm font-extrabold">
          <span className={isUpcomingJob(job) ? "text-amber-700" : "text-navy-muted"}>
            {job.startsAt && `${isUpcomingJob(job) ? "Başvuru başlayacak" : "Başvuru başladı"}: ${formatDate(toIstanbulInput(job.startsAt))}`}
          </span>
          <span className="flex items-center gap-1.5 text-navy">
            Son başvuru ve şartlar <ExternalLink className="h-4 w-4" aria-hidden />
          </span>
        </div>
      </div>
    </a>
  );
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
