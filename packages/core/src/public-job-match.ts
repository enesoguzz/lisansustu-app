/**
 * Kamu ilanlarını adayın bilgilerine göre süzer.
 * RSS yayınında ilanın şartları (taban puan, bölüm, yaş) yoktur. Bu yüzden yalnızca başlıktan ve ilan türünden
 * kesin anlaşılan uyumsuzluklar elenir; anlaşılamayan ilan "belirsiz" kalır ve gizlenmez.
 */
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

export type Candidate = { education?: EducationLevel; field?: JobField; kpss?: "var" | "yok" };
export type JobMatch = "uygun" | "belirsiz" | "uymuyor";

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
  return Boolean(c.education || c.field || c.kpss);
}

/** Kayıtlı bilgiyi denetler; tanınmayan değerleri atar. */
export function cleanCandidate(input: unknown): Candidate {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const result: Candidate = {};
  if (typeof raw.education === "string" && Object.hasOwn(EDUCATION_LEVELS, raw.education)) result.education = raw.education as EducationLevel;
  if (typeof raw.field === "string" && Object.hasOwn(JOB_FIELDS, raw.field)) result.field = raw.field as JobField;
  if (raw.kpss === "var" || raw.kpss === "yok") result.kpss = raw.kpss;
  return result;
}

export function matchPublicJob(job: Pick<PublicJob, "title" | "category">, candidate: Candidate): JobMatch {
  const title = foldTurkish(job.title);
  const category = foldTurkish(job.category);
  const { education, field, kpss } = candidate;

  if (kpss === "yok" && category.includes("merkezi yerlestirme")) return "uymuyor";
  if (education) {
    if ((category.startsWith("a grubu") || NEEDS_BACHELOR.test(title)) && below(education, "lisans")) return "uymuyor";
    if (NEEDS_ASSOCIATE.test(title) && below(education, "onlisans")) return "uymuyor";
  }
  if (field) {
    const professions = PROFESSIONS.filter(([, pattern]) => pattern.test(title)).map(([key]) => key);
    if (professions.includes(field) || (field === "iktisadi" && ECONOMICS.test(title))) return "uygun";
    // Sözleşmeli bilişim ilanlarına diğer mühendislik mezunları da başvurabildiğinden mühendise gizlenmez.
    if (field === "muhendislik" && professions.includes("bilisim")) return "belirsiz";
    if (professions.length > 0) return "uymuyor";
  }
  return "belirsiz";
}
