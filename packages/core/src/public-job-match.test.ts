import { describe, expect, it } from "vitest";
import { cleanCandidate, matchPublicJob, type Candidate } from "./public-job-match";

const match = (title: string, candidate: Candidate, category = "Sözleşmeli Personel İlanları") => matchPublicJob({ title, category }, candidate);

describe("kamu ilanı eşleştirme", () => {
  it("bilgi yoksa hiçbir ilanı elemez", () => {
    expect(match("18 SÖZLEŞMELİ MÜHENDİS ALIMI", {})).toBe("belirsiz");
  });
  it("başlıkta geçen mesleği alanla karşılaştırır", () => {
    const title = "SÖZLEŞMELİ PERSONEL ALIM İLANI - BİLGİSAYAR MÜHENDİSİ (İSTANBUL)";
    expect(match(title, { field: "bilisim" })).toBe("uygun");
    expect(match(title, { field: "muhendislik" })).toBe("uygun");
    expect(match(title, { field: "hukuk" })).toBe("uymuyor");
    expect(match("SÖZLEŞMELİ BİLİŞİM PERSONELİ ALIMI", { field: "muhendislik" })).toBe("belirsiz");
    expect(match("5 ŞOFÖR ALIMI", { field: "diger" })).toBe("uymuyor");
  });
  it("mesleği anlaşılmayan ilanı gizlemez", () => {
    expect(match("4/B SÖZLEŞMELİ PERSONEL ALIM İLANI", { field: "hukuk", education: "lise", kpss: "yok" })).toBe("belirsiz");
    expect(match("DOĞA KORUMA VE MİLLİ PARKLAR PERSONEL ALIMI", { field: "hukuk" })).toBe("belirsiz");
  });
  it("öğrenim düzeyi yetmeyen ilanı eler", () => {
    expect(match("UZMAN YARDIMCILIĞI YARIŞMA SINAVI", { education: "onlisans" }, "A Grubu Memur (Kariyer Meslek)")).toBe("uymuyor");
    expect(match("UZMAN YARDIMCILIĞI YARIŞMA SINAVI", { education: "lisans" }, "A Grubu Memur (Kariyer Meslek)")).toBe("belirsiz");
    expect(match("4 TEKNİKER ALIMI", { education: "lise" })).toBe("uymuyor");
  });
  it("KPSS puanı olmayana ÖSYM yerleştirmesini göstermez", () => {
    expect(match("PERSONEL ALIMI", { kpss: "yok" }, "Merkezi Yerleştirme (ÖSYM)")).toBe("uymuyor");
    expect(match("PERSONEL ALIMI", { kpss: "var" }, "Merkezi Yerleştirme (ÖSYM)")).toBe("belirsiz");
  });
  it("müfettişliği iktisatta öne çıkarır, başka lisans alanından gizlemez", () => {
    expect(match("VERGİ MÜFETTİŞ YARDIMCILIĞI GİRİŞ SINAVI", { field: "iktisadi" })).toBe("uygun");
    expect(match("VERGİ MÜFETTİŞ YARDIMCILIĞI GİRİŞ SINAVI", { field: "muhendislik" })).toBe("belirsiz");
  });
  it("bozuk kayıtlı bilgiyi atar", () => {
    expect(cleanCandidate({ education: "toString", field: "hukuk", kpss: 1 })).toEqual({ field: "hukuk" });
    expect(cleanCandidate("x")).toEqual({});
  });
});
