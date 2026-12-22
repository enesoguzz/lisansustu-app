/**
 * Kamu işe alım ilanları: Kariyer Kapısı'nın resmî RSS yayınını okur (https://kariyerkapisi.gov.tr/RSS).
 * Yayında son başvuru tarihi yoktur; tarih için ziyaretçi ilanın resmî sayfasına yönlendirilir.
 */
import type { JobRequirements } from "./public-job-requirements";
import { squish } from "./text";

export type PublicJob = {
  id: string;
  /** İlanı veren kurum: "ADALET BAKANLIĞI" */
  institution: string;
  title: string;
  /** Kariyer Kapısı'nın ilan türü: "Merkezi Yerleştirme (ÖSYM)" */
  category: string;
  /** İlanın resmî sayfası */
  url: string;
  logo: string | null;
  /** Başvuruların başladığı an. Yayının pubDate alanı budur; ilan önceden duyurulduğunda gelecekte olabilir. */
  startsAt: string | null;
  /** Elle girilen şartlar. Yayında yoktur, sunucu ekler; girilmemişse alan bulunmaz. */
  requirements?: JobRequirements;
};

const OFFICIAL_ORIGIN = "https://kariyerkapisi.gov.tr";
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decode(text: string): string {
  return text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (whole, hex, dec, name) => {
    if (name) return NAMED[name] ?? whole;
    const code = hex ? parseInt(hex, 16) : Number(dec);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

function tag(item: string, name: string): string {
  const raw = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(item)?.[1] ?? "";
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(raw);
  return squish(cdata ? cdata[1] : decode(raw));
}

function parseUrl(text: string): URL | null {
  try {
    const url = new URL(text);
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** "KURUM - BAŞLIK" metnini ayırır; başlıkta yinelenen kurum adını atar. */
function splitTitle(text: string): { institution: string; title: string } {
  const at = text.indexOf(" - ");
  if (at < 0) return { institution: "", title: text };
  const institution = text.slice(0, at).trim();
  let title = text.slice(at + 3).trim();
  if (title.startsWith(`${institution} - `)) title = title.slice(institution.length + 3).trim();
  return { institution, title };
}

/** Başvurusu henüz başlamamış ilan mı? */
export function isUpcomingJob(job: PublicJob, now: Date = new Date()): boolean {
  return job.startsAt !== null && Date.parse(job.startsAt) > now.getTime();
}

/**
 * RSS metnini ilanlara çevirir. Önce başvurusu başlamış ilanlar (en yenisi başta), sonra yakında başlayacaklar
 * (en yakını başta) gelir. RSS olmayan metinde hata verir; okunamayan ilanı atlar.
 */
export function parsePublicJobs(xml: string, now: Date = new Date()): PublicJob[] {
  if (!/<rss[\s>]/.test(xml) || !xml.includes("</rss>")) throw new Error("Kariyer Kapısı yanıtı RSS değil.");
  const jobs = new Map<string, PublicJob>();
  for (const [, item] of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)) {
    const url = parseUrl(tag(item, "link"));
    const { institution, title } = splitTitle(tag(item, "title"));
    if (!url || !title) continue;
    const logo = parseUrl(decode(/<enclosure\s[^>]*?url="([^"]*)"/.exec(item)?.[1] ?? ""));
    const time = Date.parse(tag(item, "pubDate"));
    const id = tag(item, "guid") || url.href;
    jobs.set(id, {
      id,
      institution,
      title,
      category: tag(item, "category"),
      url: url.href,
      logo: logo?.origin === OFFICIAL_ORIGIN ? logo.href : null,
      startsAt: Number.isNaN(time) ? null : new Date(time).toISOString(),
    });
  }
  return [...jobs.values()].sort((a, b) => {
    const upcoming = isUpcomingJob(a, now);
    if (upcoming !== isUpcomingJob(b, now)) return upcoming ? 1 : -1;
    const order = (a.startsAt ?? "").localeCompare(b.startsAt ?? "");
    return upcoming ? order : -order;
  });
}

/** Kariyer Kapısı RSS Tasarım Kılavuzu: 100 karakteri geçen başlık "..." ile kısaltılır. */
export function shortJobTitle(title: string, max = 100): string {
  const chars = Array.from(title);
  return chars.length <= max ? title : `${chars.slice(0, max).join("").trimEnd()}...`;
}
