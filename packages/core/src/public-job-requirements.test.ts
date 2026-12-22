import { describe, expect, it } from "vitest";
import { describeEducation, describeScoreRules, findJobRequirements, type JobRequirements, type ScoreRule } from "./public-job-requirements";

const job = (id: string, title = "PERSONEL ALIMI") => ({ id, title, category: "Sözleşmeli Personel İlanları" });
const kpss = (...rules: ScoreRule[]): JobRequirements => ({ positions: rules.map((rule) => ({ education: ["lise"], kpss: rule, language: null })), source: "ozet" });

describe("ilan şartları", () => {
  it("kaydı ilan adresinden bulur", () => {
    const found = findJobRequirements(job("https://kariyerkapisi.gov.tr/IlanDetay?i=0C36199B-a675-4ed5-b418-7df9decea6fa"));
    expect(found?.positions[0]).toMatchObject({ kpss: 70, language: 60 });
  });
  it("kaydı olmayan ilana şart uydurmaz", () => {
    expect(findJobRequirements(job("https://kariyerkapisi.gov.tr/IlanDetay?i=constructor"))).toBeUndefined();
    expect(describeScoreRules(undefined, "kpss")).toBe("Henüz girilmedi, ilana bak");
  });
  it("puan şartını yazıya çevirir", () => {
    expect(describeScoreRules(kpss(70), "kpss")).toBe("En az 70");
    expect(describeScoreRules(kpss(70, 60, 70), "kpss")).toBe("Kadroya göre en az 60 ya da 70");
    expect(describeScoreRules(kpss(70, "yok"), "kpss")).toBe("Kadroya göre en az 70, bazılarında şart yok");
    expect(describeScoreRules({ ...kpss("yok"), kpssNote: "Kura ile alım" }, "kpss")).toBe("Şart yok (Kura ile alım)");
    expect(describeScoreRules(kpss(70), "language")).toBe("Şart bilgisi bulunamadı, ilana bak");
  });
  it("öğrenim şartını yazıya çevirir", () => {
    expect(describeEducation({ positions: [{ education: ["lisans", "lisansustu"], kpss: 60, language: null }, { education: ["lise"], kpss: 60, language: null }], source: "ozet" })).toBe("Lise, lisans");
  });
});
