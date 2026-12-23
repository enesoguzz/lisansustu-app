import { describe, expect, it } from "vitest";
import { isUpcomingJob, parsePublicJobs, shortJobTitle } from "./public-jobs";

const item = (fields: string) => `<item>${fields}</item>`;
const feed = (...items: string[]) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Kaynak</title><link>https://kariyerkapisi.gov.tr/</link>${items.join("")}</channel></rss>`;
const A = item(`<guid isPermaLink="true">a</guid><link>https://kariyerkapisi.gov.tr/IlanDetay?i=a&amp;x=1</link><category>Sözleşmeli Personel İlanları</category>
  <title>ADALET BAKANLIĞI - 18 MÜHENDİS &amp; MİMAR ALIMI - ANKARA</title><pubDate>Wed, 09 Dec 2026 09:00:00 +0300</pubDate>
  <enclosure url="https://kariyerkapisi.gov.tr/UPS/a.png" type="image/png" length="1" />`);
const B = item(`<guid>b</guid><link>https://kariyerkapisi.gov.tr/IlanDetay?i=b</link><title>KIYI EMNİYETİ - KIYI EMNİYETİ - PERSONEL ALIMI</title><pubDate>Fri, 18 Dec 2026 12:00:00 +0300</pubDate>
  <enclosure url="https://baska.example/b.png" type="image/png" length="1" />`);

describe("Kariyer Kapısı RSS", () => {
  it("ilanı kurum, başlık, tür, adres, logo ve tarihe ayırır", () => {
    expect(parsePublicJobs(feed(A))).toEqual([
      {
        id: "a",
        institution: "ADALET BAKANLIĞI",
        title: "18 MÜHENDİS & MİMAR ALIMI - ANKARA",
        category: "Sözleşmeli Personel İlanları",
        url: "https://kariyerkapisi.gov.tr/IlanDetay?i=a&x=1",
        logo: "https://kariyerkapisi.gov.tr/UPS/a.png",
        startsAt: "2026-12-09T06:00:00.000Z",
      },
    ]);
  });
  it("başvurusu başlamış ilanları önce, yakında başlayacakları en yakından uzağa sıralar", () => {
    const at = (id: string, date: string) => item(`<guid>${id}</guid><link>https://kariyerkapisi.gov.tr/${id}</link><title>K - ${id}</title><pubDate>${date}</pubDate>`);
    const now = new Date("2026-12-22T12:00:00+03:00");
    const jobs = parsePublicJobs(feed(at("mart", "Mon, 01 Mar 2027 09:00:00 +0300"), at("eski", "Wed, 09 Dec 2026 09:00:00 +0300"), at("ocak", "Mon, 04 Jan 2027 08:30:00 +0300"), at("yeni", "Tue, 22 Dec 2026 10:00:00 +0300")), now);
    expect(jobs.map((j) => j.id)).toEqual(["yeni", "eski", "ocak", "mart"]);
    expect(jobs.map((j) => isUpcomingJob(j, now))).toEqual([false, false, true, true]);
  });
  it("yinelenen ilanı, yinelenen kurum adını ve yabancı logoyu atar", () => {
    const jobs = parsePublicJobs(feed(A, B, A), new Date("2026-12-22T12:00:00+03:00"));
    expect(jobs.map((j) => j.id)).toEqual(["b", "a"]);
    expect(jobs[0]).toMatchObject({ institution: "KIYI EMNİYETİ", title: "PERSONEL ALIMI", logo: null });
  });
  it("güvensiz adresli ilanı atlar, CDATA başlığı okur", () => {
    const bad = item("<link>javascript:alert(1)</link><title>X - Y</title>");
    const cdata = item("<link>https://kariyerkapisi.gov.tr/c</link><title><![CDATA[TÜİK - A & B]]></title><pubDate>bozuk</pubDate>");
    expect(parsePublicJobs(feed(bad, cdata))).toMatchObject([{ id: "https://kariyerkapisi.gov.tr/c", title: "A & B", startsAt: null }]);
  });
  it("boş yayını kabul eder, RSS olmayan ya da yarım yanıtta hata verir", () => {
    expect(parsePublicJobs(feed())).toEqual([]);
    expect(() => parsePublicJobs("<html>Bakım</html>")).toThrow();
    expect(() => parsePublicJobs(feed(A).slice(0, 200))).toThrow();
  });
  it("uzun başlığı 100 karakterde keser", () => {
    expect(shortJobTitle("a".repeat(100))).toHaveLength(100);
    expect(shortJobTitle("a".repeat(101))).toBe("a".repeat(100) + "...");
  });
});
