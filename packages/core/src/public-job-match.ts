/**
 * Kamu ilanlarını adayın bilgilerine göre süzer.
 * İlanın girilmiş şartları varsa öğrenim ve puan onlarla karşılaştırılır. Yoksa yalnızca başlıktan ve ilan türünden
 * kesin anlaşılan uyumsuzluklar elenir; anlaşılamayan ilan "belirsiz" kalır ve gizlenmez.
 */
import type { JobPosition, ScoreRule } from "./public-job-requirements";
import type { PublicJob } from "./public-jobs";
import { foldTurkish } from "./text";

export const EDUCATION_LEVELS = {
  ilkogretim: "İlköğretim",
  lise: "Lise",
  onlisans: "Ön lisans",
  lisans: "Lisans",
  lisansustu: "Yüksek lisans ya da doktora",
} as const;
export type EducationLevel = keyof typeof EDUCATION_LEVELS;

export const JOB_FIELDS = {
  bilisim: "Bilgisayar ve bilişim",
  muhendislik: "Mühendislik ve mimarlık",
  iktisadi: "İktisat, işletme, maliye",
  hukuk: "Hukuk",
  saglik: "Sağlık",
  psikoloji: "Psikoloji ve sosyal hizmet",
  restorasyon: "Restorasyon ve sanat",
  teknik: "Teknisyen ve tekniker",
  guvenlik: "Koruma ve güvenlik",
  sofor: "Şoför",
  denizcilik: "Denizcilik",
  diger: "Diğer",
} as const;
export type JobField = keyof typeof JOB_FIELDS;

/** Adayın puanı (0-100); "yok" ise o sınavdan puanı yoktur, alan boşsa aday belirtmemiştir. */
export type CandidateScore = number | "yok";
export type Candidate = { education?: EducationLevel; field?: JobField; kpss?: CandidateScore; language?: CandidateScore };
export type JobMatch = {
  /** "uygun": girilen öğrenim ve puan bilgilerinin hepsi ilanın şartlarıyla karşılaştırıldı ve yetiyor. */
  status: "uygun" | "belirsiz" | "uymuyor";
  /** Adayın alanı ilanın başlığında geçiyor. */
  fieldMatch: boolean;
  /** Uymuyorsa nedeni: "KPSS puanın yetmiyor" */
  reason?: string;
};

/** Başlıkta geçtiğinde ilanın o mesleğe özel olduğunu gösteren sözcükler (sadeleştirilmiş yazımla). */
const PROFESSIONS: [JobField, RegExp][] = [
  ["bilisim", /\b(bilisim|bilgisayar|yazilim|siber guvenlik uzman)/],
  ["muhendislik", /\b(muhendis|mimar)/],
  ["hukuk", /\b(avukat|hukuk musavir|hakim ve savci|hakim aday)/],
  ["saglik", /\b(hemsire|ebe\b|hekim|tabip|eczaci|saglik personel|saglik tekn|fizyoterapist|diyetisyen)/],
  ["psikoloji", /\b(psikolog|sosyal calismaci)/],
  ["restorasyon", /\brestorat/],
  ["teknik", /\b(teknisyen|tekniker)/],
  ["guvenlik", /\bguvenlik gorevli/],
  ["sofor", /\bsofor/],
  ["denizcilik", /\bgemi ?adam/],
];
/** Bu ilanlar başka bölümlere de açık olabildiği için yalnızca öne çıkarılır, diğer alanlardan gizlenmez. */
const ECONOMICS = /\b(mufettis|kontrolor|muhasebat|mali hizmetler)/;
const NEEDS_BACHELOR = /\b(muhendis|mimar(?!i)|avukat|psikolog|mufettis|kontrolor|uzman yardimci|fakulte|bilisim personel)/;
const NEEDS_ASSOCIATE = /\btekniker/;

const LEVELS = Object.keys(EDUCATION_LEVELS) as EducationLevel[];
const below = (level: EducationLevel, needed: EducationLevel) => LEVELS.indexOf(level) < LEVELS.indexOf(needed);

export function hasCandidateInfo(c: Candidate): boolean {
  return Boolean(c.education || c.field) || c.kpss !== undefined || c.language !== undefined;
}

export function isValidScore(value: unknown): value is number {
  return typeof value === "number" && value >= 0 && value <= 100;
}

/** Kayıtlı bilgiyi denetler; tanınmayan değerleri atar. */
export function cleanCandidate(input: unknown): Candidate {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const result: Candidate = {};
  if (typeof raw.education === "string" && Object.hasOwn(EDUCATION_LEVELS, raw.education)) result.education = raw.education as EducationLevel;
  if (typeof raw.field === "string" && Object.hasOwn(JOB_FIELDS, raw.field)) result.field = raw.field as JobField;
  for (const key of ["kpss", "language"] as const) {
    const score = raw[key];
    if (score === "yok" || isValidScore(score)) result[key] = score;
  }
  return result;
}

/** true: yetiyor, false: yetmiyor, null: ilanın şartı bilinmiyor. */
function meetsScore(rule: ScoreRule, score: CandidateScore): boolean | null {
  if (rule === "yok") return true;
  if (rule === null || rule === "degisir") return null;
  if (score === "yok") return false;
  return rule === "puan" || score >= rule;
}

function matchPositions(positions: JobPosition[], { education, kpss, language }: Candidate): Pick<JobMatch, "status" | "reason"> {
  const open = positions.filter((p) => !education || !p.education || p.education.includes(education));
  if (!open.length) return { status: "uymuyor", reason: "Öğrenim durumun uymuyor" };
  const results = open.map((p) => ({
    education: education && p.education === null ? null : true,
    kpss: kpss === undefined ? true : meetsScore(p.kpss, kpss),
    language: language === undefined ? true : meetsScore(p.language, language),
  }));
  const fits = results.filter((r) => r.kpss !== false && r.language !== false);
  if (!fits.length) {
    if (results.every((r) => r.kpss === false)) return { status: "uymuyor", reason: kpss === "yok" ? "KPSS puanı gerekiyor" : "KPSS puanın yetmiyor" };
    if (results.every((r) => r.language === false)) return { status: "uymuyor", reason: language === "yok" ? "Yabancı dil puanı gerekiyor" : "Yabancı dil puanın yetmiyor" };
    return { status: "uymuyor", reason: "KPSS ya da yabancı dil puanın yetmiyor" };
  }
  const entered = education !== undefined || kpss !== undefined || language !== undefined;
  return { status: entered && fits.some((r) => r.education && r.kpss && r.language) ? "uygun" : "belirsiz" };
}

/** Şartları girilmemiş ilanda öğrenim uyumsuzluğunu başlıktan ve türden anlar. */
function educationTooLow(title: string, category: string, education: EducationLevel): boolean {
  if (category.startsWith("a grubu") || NEEDS_BACHELOR.test(title)) return below(education, "lisans");
  return NEEDS_ASSOCIATE.test(title) && below(education, "onlisans");
}

export function matchPublicJob(job: Pick<PublicJob, "title" | "category" | "requirements">, candidate: Candidate): JobMatch {
  const title = foldTurkish(job.title);
  const { education, field } = candidate;
  const professions = PROFESSIONS.filter(([, pattern]) => pattern.test(title)).map(([key]) => key);
  const fieldMatch = field !== undefined && (professions.includes(field) || (field === "iktisadi" && ECONOMICS.test(title)));

  if (field && !fieldMatch && professions.length > 0) {
    // Sözleşmeli bilişim ilanlarına diğer mühendislik mezunları da başvurabildiğinden mühendise gizlenmez.
    const open = field === "muhendislik" && professions.includes("bilisim");
    if (!open) return { status: "uymuyor", fieldMatch, reason: "Başka bir meslek için" };
  }
  if (job.requirements) return { ...matchPositions(job.requirements.positions, candidate), fieldMatch };
  if (education && educationTooLow(title, foldTurkish(job.category), education)) return { status: "uymuyor", fieldMatch, reason: "Öğrenim durumun uymuyor" };
  return { status: "belirsiz", fieldMatch };
}
