import { describe, expect, it } from "vitest";
import { cleanCandidate, matchPublicJob, type Candidate } from "./public-job-match";
import { findJobRequirements, type JobRequirements } from "./public-job-requirements";

const SOZLESMELI = "Sözleşmeli Personel İlanları";
const OSYM = "Merkezi Yerleştirme (ÖSYM)";
const match = (title: string, candidate: Candidate, category = SOZLESMELI) =>
  matchPublicJob({ title, category, requirements: findJobRequirements({ id: "deneme", title, category }) }, candidate);
const status = (title: string, candidate: Candidate, category?: string) => match(title, candidate, category).status;

describe("şartları girilmemiş ilan", () => {
  it("bilgi yoksa hiçbir ilanı elemez", () => {
    expect(status("18 SÖZLEŞMELİ MÜHENDİS ALIMI", {})).toBe("belirsiz");
  });
  it("başlıkta geçen mesleği alanla karşılaştırır", () => {
    const title = "SÖZLEŞMELİ PERSONEL ALIM İLANI - BİLGİSAYAR MÜHENDİSİ (İSTANBUL)";
    expect(match(title, { field: "bilisim" }).fieldMatch).toBe(true);
    expect(match(title, { field: "muhendislik" }).fieldMatch).toBe(true);
    expect(status(title, { field: "hukuk" })).toBe("uymuyor");
    expect(match("SÖZLEŞMELİ BİLİŞİM PERSONELİ ALIMI", { field: "muhendislik" })).toEqual({ status: "belirsiz", fieldMatch: false });
    expect(status("5 ŞOFÖR ALIMI", { field: "diger" })).toBe("uymuyor");
  });
  it("şartı bilinmeyen ilanı puana göre gizlemez", () => {
    expect(status("4/B SÖZLEŞMELİ PERSONEL ALIM İLANI", { field: "hukuk", education: "lise", kpss: "yok", language: 10 })).toBe("belirsiz");
    expect(status("DOĞA KORUMA VE MİLLİ PARKLAR PERSONEL ALIMI", { field: "hukuk" })).toBe("belirsiz");
  });
  it("öğrenim düzeyi yetmeyen ilanı eler", () => {
    expect(status("UZMAN YARDIMCILIĞI YARIŞMA SINAVI", { education: "onlisans" }, "A Grubu Memur (Kariyer Meslek)")).toBe("uymuyor");
    expect(status("UZMAN YARDIMCILIĞI YARIŞMA SINAVI", { education: "lisans" }, "A Grubu Memur (Kariyer Meslek)")).toBe("belirsiz");
    expect(status("4 TEKNİKER ALIMI", { education: "lise" })).toBe("uymuyor");
  });
  it("ÖSYM yerleştirmesinde genel kuralı kullanır", () => {
    expect(match("PERSONEL ALIMI", { kpss: "yok" }, OSYM)).toMatchObject({ status: "uymuyor", reason: "KPSS puanı gerekiyor" });
    expect(status("PERSONEL ALIMI", { kpss: 55 }, OSYM)).toBe("uygun");
    expect(status("ÖSYM MERKEZİ YERLEŞTİRME DUYURUSU", { education: "ilkogretim" })).toBe("uymuyor");
  });
  it("müfettişliği iktisatta öne çıkarır, başka lisans alanından gizlemez", () => {
    expect(match("VERGİ MÜFETTİŞ YARDIMCILIĞI GİRİŞ SINAVI", { field: "iktisadi" }).fieldMatch).toBe(true);
    expect(status("VERGİ MÜFETTİŞ YARDIMCILIĞI GİRİŞ SINAVI", { field: "muhendislik" })).toBe("belirsiz");
  });
});

describe("şartları girilmiş ilan", () => {
  // Uzman kadrosu 80 KPSS ve 70 dil, büro kadrosu 70 KPSS ister; dil aramaz.
  const requirements: JobRequirements = {
    positions: [
      { education: ["lisans"], kpss: 80, language: 70 },
      { education: ["onlisans"], kpss: 70, language: "yok" },
    ],
    source: "resmi",
  };
  const check = (candidate: Candidate, r = requirements) => matchPublicJob({ title: "PERSONEL ALIMI", category: SOZLESMELI, requirements: r }, candidate);

  it("puanı kadronun tabanıyla karşılaştırır", () => {
    expect(check({ education: "lisans", kpss: 80, language: 70 }).status).toBe("uygun");
    expect(check({ education: "lisans", kpss: 79.9 })).toMatchObject({ status: "uymuyor", reason: "KPSS puanın yetmiyor" });
    expect(check({ education: "lisans", kpss: 90, language: 69 })).toMatchObject({ status: "uymuyor", reason: "Yabancı dil puanın yetmiyor" });
    expect(check({ education: "lisans", language: "yok" })).toMatchObject({ status: "uymuyor", reason: "Yabancı dil puanı gerekiyor" });
    expect(check({ education: "onlisans", kpss: 70, language: "yok" }).status).toBe("uygun");
  });
  it("öğrenim girilmediyse kadrolardan birinin uyması yeter", () => {
    expect(check({ kpss: 72, language: "yok" }).status).toBe("uygun");
    expect(check({ kpss: 72, language: 80 }).status).toBe("uygun");
    expect(check({ kpss: 60 }).status).toBe("uymuyor");
  });
  it("aranmayan öğrenim düzeyini eler", () => {
    for (const education of ["ilkogretim", "lise", "lisansustu"] as const) expect(check({ education }).status).toBe("uymuyor");
  });
  it("bilinmeyen şartı uygun saymaz ama gizlemez", () => {
    const unknown: JobRequirements = { positions: [{ education: null, kpss: 60, language: null }], source: "ozet" };
    expect(check({ kpss: 70 }, unknown).status).toBe("uygun");
    expect(check({ kpss: 70, language: 50 }, unknown).status).toBe("belirsiz");
    expect(check({ education: "lise", kpss: 70 }, unknown).status).toBe("belirsiz");
    expect(check({ field: "hukuk" }, unknown).status).toBe("belirsiz");
  });
});

describe("kayıtlı aday bilgisi", () => {
  it("bozuk değerleri atar", () => {
    expect(cleanCandidate({ education: "toString", field: "hukuk", kpss: 101, language: "var" })).toEqual({ field: "hukuk" });
    expect(cleanCandidate({ kpss: 0, language: "yok" })).toEqual({ kpss: 0, language: "yok" });
    expect(cleanCandidate("x")).toEqual({});
  });
});
