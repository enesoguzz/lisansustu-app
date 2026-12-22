import { createClient } from "@supabase/supabase-js";
import { parsePublicJobs } from "@lisansustu/core";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

/** Kariyer Kapısı'nın resmî RSS yayını. Uçtan uca denemeler kendi sahte yayınını verir. */
const RSS_URL = process.env.KARIYER_KAPISI_RSS_URL ?? "https://kariyerkapisi.gov.tr/RSS";
/** Kaynağa en çok saatte bir gidilir; aradaki istekler saklanan yanıtı alır. */
const REFRESH_SECONDS = 3600;

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/**
 * Yayının sitede kullanımı için Kariyer Kapısı'ndan yazılı izin beklenirken ilanlar yalnızca davetli üyelere ve
 * yöneticilere verilir. Bu yüzden has_access() kullanılmaz: site herkese açılsa da burası kapalı kalır.
 */
async function isMember(token: string): Promise<boolean | null> {
  const db = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data } = await db.auth.getUser(token);
  if (!data.user) return null;
  const { data: profile, error } = await db.from("profiles").select("role, beta_access_at").eq("id", data.user.id).maybeSingle<{ role: string; beta_access_at: string | null }>();
  if (error) throw error;
  return profile !== null && (profile.role === "admin" || profile.beta_access_at !== null);
}

/** Güncel kamu ilanları. Web ve ileride mobil uygulama, üyenin oturum anahtarıyla ister. */
export async function GET(request: Request) {
  const token = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return reply({ error: "Önce giriş yapmalısın." }, 401);
  try {
    const member = await isMember(token);
    if (member === null) return reply({ error: "Oturumun sona ermiş. Yeniden giriş yap." }, 401);
    if (!member) return reply({ error: "Kamu ilanlarını şimdilik yalnızca davetli üyeler görebiliyor." }, 403);

    const response = await fetch(RSS_URL, { next: { revalidate: REFRESH_SECONDS }, signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`Kariyer Kapısı RSS: ${response.status}`);
    return reply({ jobs: parsePublicJobs(await response.text()) });
  } catch (error) {
    console.error("Kamu ilanları alınamadı:", error);
    return reply({ error: "Kariyer Kapısı'na şu an ulaşılamıyor. Biraz sonra tekrar dene." }, 502);
  }
}
