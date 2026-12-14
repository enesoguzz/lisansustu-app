/**
 * Ziyaretçi sayfalarının veritabanı işlemleri: ilanlar, üyenin puanları ve davet kodu.
 * Hepsi tarayıcıdan, giriş yapan üyenin oturumuyla çalışır; kimin neyi göreceğini veritabanındaki
 * erişim kuralları belirler (supabase/migrations/0005_closed_beta.sql). Mobil uygulama aynı sorguları kullanabilir.
 */
import {
  APPLICANT_SCHEMA,
  check,
  type ApplicantProfile,
  type Degree,
  type Field,
  type ListingDetails,
  type Mode,
  type RuleLike,
  type Semester,
  type TeachingLanguage,
  type TimelineItem,
  type UniversityKind,
} from "@lisansustu/core";
import { createClient } from "@/lib/supabase/client";
import { all, DataError, unwrap, type Result } from "@/lib/admin/data";

/** `listing_overview` görünümünün bir satırı: ilan, programı, üniversitesi ve dönemi. */
export type ListingOverview = {
  id: string;
  call_id: string;
  program_id: string;
  university_id: string;
  degree: Degree;
  mode: Mode;
  language: TeachingLanguage;
  accepting: boolean;
  application_end: string | null;
  application_start: string | null;
  quota_total: number | null;
  ales_required: boolean | null;
  ales_say_min: number | null;
  ales_soz_min: number | null;
  ales_ea_min: number | null;
  gpa_min4: number | null;
  lang_required: boolean | null;
  yds_min: number | null;
  details: ListingDetails;
  source_url: string | null;
  updated_at: string;
  program_name: string;
  program_slug: string;
  institute: string | null;
  field: Field | null;
  program_url: string | null;
  university_name: string;
  university_short_name: string | null;
  university_slug: string;
  city: string | null;
  university_kind: UniversityKind | null;
  university_website: string | null;
  call_title: string;
  academic_year: number;
  semester: Semester;
  timeline: TimelineItem[];
  call_notes: string | null;
  apply_url: string | null;
  sample: boolean;
};

const db = () => createClient();

/** Görünüm sayısal sütunları metin olarak döndürebilir; karşılaştırmada sayı kullanılsın. */
function numbers(row: ListingOverview): ListingOverview {
  const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return {
    ...row,
    ales_say_min: n(row.ales_say_min),
    ales_soz_min: n(row.ales_soz_min),
    ales_ea_min: n(row.ales_ea_min),
    gpa_min4: n(row.gpa_min4),
    yds_min: n(row.yds_min),
  };
}

export async function listListingOverviews(): Promise<ListingOverview[]> {
  const rows = await all((from, to) => db().from("listing_overview").select("*").order("id").range(from, to).returns<ListingOverview[]>());
  return rows.map(numbers);
}

export async function getListingOverview(id: string): Promise<ListingOverview | null> {
  // Adresteki kimlik bozuksa veritabanına sormadan "bulunamadı" denir.
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const row = await unwrap(db().from("listing_overview").select("*").eq("id", id).maybeSingle<ListingOverview>());
  return row ? numbers(row) : null;
}

/** Bir programın aynı dönemdeki diğer ilanları (ör. aynı programın doktorası). */
export async function listSiblings(programId: string, exceptId: string): Promise<ListingOverview[]> {
  const rows = await unwrap(db().from("listing_overview").select("*").eq("program_id", programId).neq("id", exceptId).returns<ListingOverview[]>());
  return (rows ?? []).map(numbers);
}

export type PublicRule = RuleLike & { university_id: string };

/** Üniversitelerin genel kuralları: ilanda yazmayan şartlar bunlardan tamamlanır. */
export function listRules(): Promise<PublicRule[]> {
  return all((from, to) => db().from("university_rules").select("university_id, institute, degree, details").order("id").range(from, to).returns<PublicRule[]>());
}

/* ------------------------------------------------------------------ üyenin puanları */

/** Kayıtlı puanları denetleyip döndürür; bozuk ya da eski biçimdeki alanlar atlanır. */
export function cleanProfile(input: unknown): ApplicantProfile {
  const { value } = check(APPLICANT_SCHEMA, input ?? {});
  return (value ?? {}) as ApplicantProfile;
}

export async function getMyProfile(userId: string): Promise<ApplicantProfile> {
  const row = await unwrap(db().from("profiles").select("academic").eq("id", userId).maybeSingle<{ academic: unknown }>());
  return cleanProfile(row?.academic);
}

export async function saveMyProfile(userId: string, profile: ApplicantProfile): Promise<void> {
  const row = await unwrap(db().from("profiles").update({ academic: profile }).eq("id", userId).select("id").maybeSingle<{ id: string }>());
  if (!row) throw new DataError({ code: "42501", message: "no row" });
}

/* ------------------------------------------------------------------ davet kodu */

export async function inviteIsValid(code: string): Promise<boolean> {
  return Boolean(await unwrap(db().rpc("invite_is_valid", { code }) as PromiseLike<Result<boolean>>));
}

export async function redeemInvite(code: string): Promise<boolean> {
  return Boolean(await unwrap(db().rpc("redeem_invite", { code }) as PromiseLike<Result<boolean>>));
}

/** Kapalı deneme açık mı? Ayar okunamazsa açık sayılır (ilanlar zaten erişim kuralıyla korunur). */
export async function isClosedBeta(): Promise<boolean> {
  try {
    const row = await unwrap(db().from("app_settings").select("closed_beta").maybeSingle<{ closed_beta: boolean }>());
    return row?.closed_beta ?? true;
  } catch {
    return true;
  }
}

/* ------------------------------------------------------------------ geri bildirim */

/** İletişim formu. Gönderen mesajı geri okuyamaz (yalnızca yönetici okur), bu yüzden satır istenmez. */
export async function sendFeedback(row: { email: string | null; message: string; page: string | null }): Promise<void> {
  await unwrap(db().from("feedback").insert(row) as unknown as PromiseLike<Result<null>>);
}
