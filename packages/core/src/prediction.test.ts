import { describe, expect, it } from "vitest";
import { gpa100To4, gpa4To100, predict, withUniversityRules, type ListingForPrediction } from "./prediction";

const cmpe: ListingForPrediction = {
  degree: "yl-tezli",
  accepting: true,
  quota_total: 20,
  field: "muhendislik",
  details: {
    ales: { required: true, options: [{ type: "SAY", min: 70 }] },
    gpa: { min4: 2.5 },
    language: { required: true, rules: [{ label: "İngilizce", options: [{ exam: "YDS", min: 60 }, { exam: "IELTS", min: 6.5 }] }] },
    evaluation: { weights: [{ item: "ALES", percent: 50 }, { item: "Lisans not ortalaması", percent: 30 }, { item: "Mülakat", percent: 20 }] },
  },
};

describe("not ortalaması dönüşümü", () => {
  it("YÖK tablosundaki noktaları verir", () => {
    expect(gpa4To100(2)).toBeCloseTo(53.33, 1);
    expect(gpa4To100(3)).toBeCloseTo(76.67, 1);
    expect(gpa4To100(4)).toBe(100);
    expect(gpa100To4(76.67)).toBeCloseTo(3, 1);
  });
});

describe("kabul tahmini", () => {
  it("puan yoksa ihtimal hesaplanmaz", () => {
    const r = predict(null, cmpe);
    expect(r.band).toBe("bilinmiyor");
    expect(r.chance).toBeNull();
  });

  it("alım yapmayan ilan", () => {
    expect(predict({ ales: { SAY: 90 } }, { ...cmpe, accepting: false }).band).toBe("alim-yok");
  });

  it("ALES alt sınırının altındaki aday şartı sağlamaz", () => {
    const r = predict({ ales: { SAY: 65 }, gpa4: 3.5, languages: [{ exam: "YDS", score: 80 }] }, cmpe);
    expect(r.band).toBe("sartlar-saglanmiyor");
    expect(r.checks.find((c) => c.key === "ales")?.status).toBe("fail");
  });

  it("başka puan türündeki ALES sayılmaz, bilinmiyor olur", () => {
    const r = predict({ ales: { EA: 90 }, gpa4: 3.5 }, cmpe);
    expect(r.checks.find((c) => c.key === "ales")?.status).toBe("unknown");
    expect(r.chance).toBeNull();
  });

  it("güçlü aday yüksek, sınırdaki aday düşük ihtimal alır", () => {
    const strong = predict({ ales: { SAY: 92 }, gpa4: 3.6, languages: [{ exam: "YDS", score: 85 }] }, cmpe);
    const edge = predict({ ales: { SAY: 71 }, gpa4: 2.55, languages: [{ exam: "YDS", score: 62 }] }, cmpe);
    expect(strong.band).toBe("yuksek");
    expect(edge.band).toBe("dusuk");
    expect(strong.chance!).toBeGreaterThan(edge.chance!);
    expect(strong.checks.every((c) => c.status === "ok")).toBe(true);
  });

  it("yöneticinin girdiği taban puanı tahminin yerine geçer", () => {
    const profile = { ales: { SAY: 85 }, gpa4: 3.2, languages: [{ exam: "YDS" as const, score: 70 }] };
    const hard = predict(profile, { ...cmpe, details: { ...cmpe.details, evaluation: { ...cmpe.details.evaluation, lastCutoff: 88 } } });
    const easy = predict(profile, { ...cmpe, details: { ...cmpe.details, evaluation: { ...cmpe.details.evaluation, lastCutoff: 65 } } });
    expect(hard.cutoffSource).toBe("ilan");
    expect(hard.chance!).toBeLessThan(easy.chance!);
  });

  it("dil sınavı girilmemişse şart bilinmiyor olur, ihtimal yine hesaplanır", () => {
    const r = predict({ ales: { SAY: 85 }, gpa4: 3.2 }, cmpe);
    expect(r.checks.find((c) => c.key === "language")?.status).toBe("unknown");
    expect(r.chance).not.toBeNull();
  });

  it("100'lük not ortalaması 4'lük sınırla karşılaştırılır", () => {
    const r = predict({ ales: { SAY: 85 }, gpa100: 60, languages: [{ exam: "YDS", score: 70 }] }, cmpe);
    expect(r.checks.find((c) => c.key === "gpa")?.status).toBe("fail");
  });

  it("not ortalamasına göre değişen ALES şartı uygulanır", () => {
    const listing: ListingForPrediction = {
      ...cmpe,
      details: {
        ales: { required: true, options: [{ type: "SAY", min: 70 }], variants: [{ when: "2,00-2,49", gpaMin: 2, gpaMax: 2.49, options: [{ type: "SAY", min: 80 }] }] },
      },
    };
    expect(predict({ ales: { SAY: 75 }, gpa4: 2.3 }, listing).band).toBe("sartlar-saglanmiyor");
    expect(predict({ ales: { SAY: 75 }, gpa4: 3.0 }, listing).band).not.toBe("sartlar-saglanmiyor");
  });

  it("alan dışı başvuru uyarılır ve puan düşürülür", () => {
    const own = predict({ ales: { SAY: 85 }, gpa4: 3.2, field: "muhendislik" }, cmpe);
    const other = predict({ ales: { SAY: 85 }, gpa4: 3.2, field: "sosyal" }, cmpe);
    expect(other.checks.some((c) => c.key === "field")).toBe(true);
    expect(other.score!).toBeLessThan(own.score!);
  });

  it("doktorada yüksek lisans ortalaması aranır", () => {
    const phd: ListingForPrediction = { ...cmpe, degree: "doktora", details: { ...cmpe.details, gpa: { min4: 2.5, masterMin4: 3 } } };
    expect(predict({ ales: { SAY: 85 }, gpa4: 3.2, masterGpa4: 2.8 }, phd).band).toBe("sartlar-saglanmiyor");
  });

  it("ALES istemeyen ilanda ALES ağırlığı not ortalamasına ve mülakata dağıtılır", () => {
    const r = predict({ gpa4: 3.5 }, { degree: "yl-tezsiz", accepting: true, details: { ales: { required: false } } });
    expect(r.chance).not.toBeNull();
  });
});

describe("genel kurallarla tamamlama", () => {
  it("ilanda olmayan şartı aynı derecenin kuralından alır, ilandakini ezmez", () => {
    const rules = [
      { institute: "", degree: "doktora" as const, details: { ales: { required: true, options: [{ type: "SAY" as const, min: 55 }] }, gpa: { min4: 2.5 } } },
    ];
    const merged = withUniversityRules({ gpa: { min4: 3 } }, rules, "doktora", "Fen Bilimleri Enstitüsü");
    expect(merged.ales?.options?.[0].min).toBe(55);
    expect(merged.gpa?.min4).toBe(3);
    expect(withUniversityRules({}, rules, "yl-tezli", null)).toEqual({});
  });
});
