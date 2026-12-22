import { connection } from "next/server";
import { findJobRequirements, parsePublicJobs } from "@lisansustu/core";

/** Kariyer Kapısı'nın resmî RSS yayını. Uçtan uca denemeler kendi sahte yayınını verir. */
const RSS_URL = process.env.KARIYER_KAPISI_RSS_URL ?? "https://kariyerkapisi.gov.tr/RSS";
/** Kaynağa en çok saatte bir gidilir; aradaki istekler saklanan yanıtı alır. */
const REFRESH_SECONDS = 3600;

/** Güncel kamu ilanları; herkese açıktır. Web ve ileride mobil uygulama kullanır. */
export async function GET() {
  // Derleme sırasında değil, istek geldiğinde çalışsın: kaynak kapalıyken site derlenebilsin.
  await connection();
  try {
    const response = await fetch(RSS_URL, { next: { revalidate: REFRESH_SECONDS }, signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`Kariyer Kapısı RSS: ${response.status}`);
    // Şartlar yayında olmadığından elle girilen kayıtlardan eklenir; mobil uygulama da buradan alır.
    const jobs = parsePublicJobs(await response.text()).map((job) => ({ ...job, requirements: findJobRequirements(job) }));
    return Response.json({ jobs }, { headers: { "Cache-Control": "public, s-maxage=600" } });
  } catch (error) {
    console.error("Kamu ilanları alınamadı:", error);
    return Response.json({ error: "Kariyer Kapısı'na şu an ulaşılamıyor. Biraz sonra tekrar dene." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
