/**
 * Kamu ilanlarının şartları. Kariyer Kapısı yayınında öğrenim, KPSS, yabancı dil ve son başvuru bilgisi yoktur;
 * buradaki kayıtlar elle girilir. Kaydı olmayan ilan için şart uydurulmaz, "henüz girilmedi" gösterilir.
 * Yeni kayıt: anahtar, ilan adresindeki `i=` değeridir.
 */
import { foldTurkish, formatNumber } from "./text";
import { EDUCATION_LEVELS, type EducationLevel } from "./public-job-match";
import type { PublicJob } from "./public-jobs";

/**
 * Sayı: taban puan. "puan": puan gerekli ama taban yok. "yok": kaynak şart olmadığını söylüyor.
 * "degisir": kadroya göre değişiyor. null: kaynakta bu konuda bilgi yok (şart yok anlamına gelmez).
 */
export type ScoreRule = number | "puan" | "yok" | "degisir" | null;
/** Bir ilandaki kadro grubu; aday gruplardan birine uyuyorsa ilana uyar. education null ise öğrenim şartı bilinmiyor. */
export type JobPosition = { education: EducationLevel[] | null; kpss: ScoreRule; language: ScoreRule };
export type JobRequirements = {
  positions: JobPosition[];
  kpssNote?: string;
  languageNote?: string;
  /** Son başvuru, İstanbul saatiyle: "2026-12-23" ya da "2026-12-23T13:00". */
  deadline?: string;
  /** "resmi": resmî ilan ya da ÖSYM duyurusu; "ozet": haber ve ilan özetleri. */
  source: "resmi" | "ozet";
};

const ILK_VE_USTU: EducationLevel[] = ["ilkogretim", "lise", "onlisans", "lisans", "lisansustu"];
const LISE: EducationLevel[] = ["lise"];
const ONLISANS: EducationLevel[] = ["onlisans"];
/** Lisans kadrosuna yüksek lisans ve doktora mezunu da lisans diplomasıyla başvurabilir. */
const LISANS: EducationLevel[] = ["lisans", "lisansustu"];
const kadro = (education: EducationLevel[] | null, kpss: ScoreRule, language: ScoreRule): JobPosition => ({ education, kpss, language });

/** ÖSYM yerleştirmesi KPSS puan sırasına göre yapılır; taban puan ilan edilmez. */
const MERKEZI: JobRequirements = {
  positions: [kadro([...LISE, ...ONLISANS, ...LISANS], "puan", "degisir")],
  kpssNote: "Yerleştirme puan sırasına göre yapılır",
  source: "resmi",
};
const KPSS_2026_2: JobRequirements = { ...MERKEZI, deadline: "2026-12-24T23:59" };
const NO_KPSS_70 = "Puanın yoksa 70 sayılır";
const RANKING_ONLY = "Puanın varsa sıralamada kullanılır";

/** Son kontrol: 22 Aralık 2026. */
const REQUIREMENTS: Record<string, JobRequirements> = {
  // KPSS-2026/2 merkezi yerleştirme
  "05df4018-1e84-446c-a0b1-df574f8647f1": KPSS_2026_2,
  "0ae7c3a2-7bb6-4593-a1e0-63f967f8b7f5": KPSS_2026_2,
  "68b4a31f-65fc-48cc-bd15-eef8ff700446": KPSS_2026_2,
  "6fd982a6-5939-4288-890d-804a87695cba": KPSS_2026_2,
  "78c6412a-1faa-4e44-bfe7-d767ae715f85": KPSS_2026_2,
  "792f9c98-5650-4999-aa3d-b6505ed2e8b5": KPSS_2026_2,
  "850b21c2-6881-4ecb-bb15-eac61d3e1c15": KPSS_2026_2,
  "8949b5ba-6f26-4db5-add9-926544b07209": KPSS_2026_2,
  "97f45197-86c1-4dad-9c4a-b6a11663a76a": KPSS_2026_2,
  "a38592c5-c8a7-4599-8629-468c6c9e98f3": KPSS_2026_2,
  "a67b7a23-97ed-4db8-bba5-0b9924869e60": KPSS_2026_2,
  "dd1fa202-73fb-44d1-a821-be81544f05a9": KPSS_2026_2,
  "e90603ef-c6ca-40df-b139-392a9868c134": KPSS_2026_2,
  "f47c1f01-069e-42b9-b3f6-d656c9633777": KPSS_2026_2,
  // Munzur Üniversitesi
  "1ddda58f-e0b0-4fd3-b59c-9c988e0b7fe5": { positions: [kadro([...LISE, ...ONLISANS, ...LISANS], 60, null)], deadline: "2026-12-23T13:00", source: "ozet" },
  // Kültür ve Turizm uzman yardımcılığı
  "6d916fc5-05d8-4480-b0ba-fde8bce2c571": { positions: [kadro(LISANS, 80, null)], kpssNote: "Bölüme göre P3, P28, P29 ya da P34", deadline: "2026-12-23", source: "ozet" },
  // TİKA
  "976153f5-4389-4e48-bbc9-15e646572b48": { positions: [kadro(LISANS, "yok", 80), kadro(LISANS, "yok", 90)], deadline: "2026-12-23T23:59", source: "ozet" },
  // Çanakkale Onsekiz Mart Üniversitesi
  "01f35120-635f-49f9-9d46-3dc18e983087": { positions: [kadro(LISANS, 60, null)], kpssNote: "P3", deadline: "2026-12-25", source: "ozet" },
  // Marmara Üniversitesi
  "a2f9194e-d8e2-4525-97a9-452b8e2d2f18": { positions: [kadro(LISE, "puan", null)], kpssNote: "P94", deadline: "2026-12-25T13:00", source: "ozet" },
  // Yurtdışı Türkler
  "69b5a525-b69a-4bc9-ae9e-a92c05fc3e9c": { positions: [kadro(LISANS, "yok", 80)], languageNote: "YDS B düzeyi", deadline: "2026-12-25T18:00", source: "ozet" },
  // Türkiye Su Enstitüsü
  "0e649e12-a1b8-4d2f-a855-540f983ac98e": { positions: [kadro(LISANS, 70, 60)], kpssNote: "P3", deadline: "2026-12-25", source: "ozet" },
  // Siber Güvenlik Başkanlığı
  "54ca1398-d1f3-4153-b224-432afdb2fbfc": { positions: [kadro([...ONLISANS, ...LISANS], 70, null), kadro([...LISE, ...ONLISANS], 60, null)], deadline: "2026-12-25", source: "ozet" },
  // TCDD sürekli işçi
  "8ca8433e-0245-4e67-b8e2-391d25512311": { positions: [kadro([...LISE, ...ONLISANS], "yok", null)], kpssNote: "Kura ile alım", deadline: "2026-12-25", source: "ozet" },
  // Doğa Koruma ve Milli Parklar, bilişim
  "5136b022-b233-438f-bba7-6bcfa2c22b13": { positions: [kadro(LISANS, "yok", "yok")], kpssNote: NO_KPSS_70, languageNote: RANKING_ONLY, deadline: "2026-12-27T23:59", source: "ozet" },
  // Atatürk Üniversitesi
  "6c29ceff-ac22-42b4-8f81-d71c4cea21d4": { positions: [kadro([...LISE, ...LISANS], 60, null)], deadline: "2026-12-28T13:00", source: "ozet" },
  // Bursa Teknik Üniversitesi
  "821e19f7-68cb-4a86-ab43-808a1aa7ee69": { positions: [kadro(LISE, 70, null)], kpssNote: "P94", deadline: "2026-12-28", source: "ozet" },
  // Hava Kuvvetleri pilot subay
  "e6e1b388-fcb5-4bfc-9adf-412e0da757d3": { positions: [kadro(LISANS, "yok", 60)], languageNote: "YDS İngilizce", deadline: "2026-12-28T17:30", source: "ozet" },
  // Orman Genel Müdürlüğü, güvenlik görevlisi
  "324b137e-63a5-49ac-a384-3205bdc9ce21": { positions: [kadro(LISE, 70, null)], kpssNote: "P94", deadline: "2026-12-28", source: "ozet" },
  // Gazi Üniversitesi
  "445bafe2-59af-4147-8dc8-0c895c85c746": { positions: [kadro([...LISE, ...ONLISANS, ...LISANS], 60, null)], deadline: "2026-12-29T13:00", source: "ozet" },
  // Mardin Artuklu Üniversitesi; ustalık kadrosunun öğrenim şartı özetlerde geçmiyor
  "80bfcf58-ee4c-42de-b2e1-55d33812395e": { positions: [kadro(LISE, 60, null), kadro(null, "yok", null)], deadline: "2026-12-29T13:00", source: "ozet" },
  // Kara Kuvvetleri sözleşmeli er ve uzman erbaş
  "92135805-df9f-4c53-b2c8-4ef7f03e7595": { positions: [kadro(ILK_VE_USTU, "yok", null)], deadline: "2026-12-29", source: "ozet" },
  "fd2c023e-494f-4d6f-a5f5-d1248ec0f650": { positions: [kadro(ILK_VE_USTU, "yok", null)], deadline: "2026-12-29", source: "ozet" },
  // Adalet Bakanlığı bilişim ve mühendis
  "362da3b6-7f28-42d7-abb0-fd8c9d7ceee2": { positions: [kadro(LISANS, "yok", "yok")], kpssNote: NO_KPSS_70, languageNote: RANKING_ONLY, deadline: "2026-12-29T23:59", source: "ozet" },
  "53df86f7-69bf-484f-819f-3ae498355b41": { positions: [kadro(LISANS, 60, null)], kpssNote: "P3", deadline: "2026-12-29T23:59", source: "ozet" },
  // Kültür ve Turizm restoratör
  "45383e1b-0989-4dd0-9af9-f32cec0b63b5": { positions: [kadro([...ONLISANS, ...LISANS], "yok", null)], deadline: "2026-12-30", source: "ozet" },
  // Hacettepe Üniversitesi bilişim
  "55f1bfc2-2536-4118-a2e9-70d470bbcc50": { positions: [kadro(LISANS, "yok", "yok")], kpssNote: NO_KPSS_70, languageNote: RANKING_ONLY, deadline: "2026-12-30", source: "ozet" },
  // Tarım ve Orman uzman yardımcılığı
  "0c36199b-a675-4ed5-b418-7df9decea6fa": { positions: [kadro(LISANS, 70, 60)], kpssNote: "Puan türü bölüme göre değişir", languageNote: "YDS ya da dengi", deadline: "2026-12-31T17:00", source: "ozet" },
  // Nükleer Düzenleme Kurumu
  "378b8c4b-4957-4880-98fb-008725c4f164": { positions: [kadro(LISANS, 80, null)], kpssNote: "P3", deadline: "2026-12-31T23:59", source: "ozet" },
  // Sağlık Bakanlığı müfettiş yardımcılığı
  "6e7b7a06-3751-4f66-9b99-23fc9c452aa6": { positions: [kadro(LISANS, 80, null)], deadline: "2026-12-31T23:59", source: "ozet" },
  // Sağlık Bakanlığı bilişim
  "cf61ced7-43f8-45d4-ba72-ba73e2a2327e": { positions: [kadro(LISANS, "yok", "yok")], kpssNote: NO_KPSS_70, deadline: "2027-01-04T15:00", source: "ozet" },
  // TCDD müfettiş yardımcısı
  "1db8aa27-5562-4aba-9392-d02382e84c8f": { positions: [kadro(LISANS, 70, null)], kpssNote: "P48", deadline: "2027-01-08", source: "ozet" },
  // Stajyer muhasebat kontrolörlüğü
  "28d3c018-8533-4786-914c-4566328ad160": { positions: [kadro(LISANS, 80, null)], kpssNote: "P48", deadline: "2027-01-08T23:59", source: "ozet" },
  // Kapadokya Alan Başkanlığı
  "3b413041-ee84-4df1-994e-a41d7838ac79": {
    positions: [kadro(LISANS, 70, "yok"), kadro(LISANS, "yok", "yok"), kadro(ONLISANS, 70, "yok"), kadro([...LISE, ...ONLISANS], 60, "yok")],
    kpssNote: "Puan aranmayan kadrolar en az 5 yıl deneyim ister",
    deadline: "2027-01-11",
    source: "resmi",
  },
  // Ankara Kalkınma Ajansı
  "7022fcd3-a485-44ee-ab68-bb56896925a1": { positions: [kadro(LISANS, 80, 70), kadro(LISANS, 70, "yok")], kpssNote: "P3", languageNote: "YDS İngilizce", deadline: "2027-01-11", source: "resmi" },
  // Kuzey Anadolu Kalkınma Ajansı
  "4090b0da-b407-421a-945e-53d9400f3571": { positions: [kadro(LISANS, 80, 70)], languageNote: "YDS İngilizce, YÖKDİL kabul edilmez", deadline: "2027-01-14", source: "ozet" },
  // Hazine ve Maliye müfettiş yardımcılığı
  "c2246833-293c-4aac-afe2-f450cb5d58ec": { positions: [kadro(LISANS, 80, "yok")], kpssNote: "P48", deadline: "2027-01-15T23:59", source: "resmi" },
  // İpekyolu Kalkınma Ajansı
  "6feffd44-bc2b-44ce-99d3-a71e39292cb4": { positions: [kadro(LISANS, 80, 70), kadro(LISANS, 70, "yok")], languageNote: "YDS C düzeyi", deadline: "2027-01-20T23:59", source: "ozet" },
  // Vergi müfettiş yardımcılığı
  "45d71c25-ba9a-4c3c-ba52-f008548990c9": { positions: [kadro(LISANS, 80, "yok")], deadline: "2027-03-12T17:30", source: "resmi" },
};

/** İlanın girilmiş şartları. Kaydı olmayan ÖSYM yerleştirmelerinde genel kural kullanılır. */
export function findJobRequirements(job: Pick<PublicJob, "id" | "title" | "category">): JobRequirements | undefined {
  const key = job.id.slice(job.id.lastIndexOf("=") + 1).toLowerCase();
  if (Object.hasOwn(REQUIREMENTS, key)) return REQUIREMENTS[key];
  return foldTurkish(`${job.title} ${job.category}`).includes("merkezi yerlestirme") ? MERKEZI : undefined;
}

/** Puan şartının kartta görünen hâli: "En az 70", "Şart yok", "Kadroya göre en az 60 ya da 70". */
export function describeScoreRules(requirements: JobRequirements | undefined, key: "kpss" | "language"): string {
  if (!requirements) return "Henüz girilmedi, ilana bak";
  const rules = [...new Set(requirements.positions.map((p) => p[key]))];
  const minimums = rules.filter((r) => typeof r === "number").sort((a, b) => a - b).map((n) => formatNumber(n));
  const free = rules.includes("yok");
  const note = requirements[key === "kpss" ? "kpssNote" : "languageNote"];
  let text: string;
  if (minimums.length) {
    text = `en az ${minimums.join(" ya da ")}`;
    if (free) text += ", bazılarında şart yok";
    text = rules.length > 1 ? `Kadroya göre ${text}` : text.replace("en", "En");
  } else if (rules.includes("puan")) text = "Puan gerekli, taban puan belirtilmemiş";
  else if (rules.includes("degisir")) text = "Kadroya göre değişir, ilana bak";
  else if (free) text = "Şart yok";
  else text = "Şart bilgisi bulunamadı, ilana bak";
  return note ? `${text} (${note})` : text;
}

/** Öğrenim şartının kartta görünen hâli: "Lise, ön lisans, lisans". */
export function describeEducation(requirements: JobRequirements | undefined): string {
  if (!requirements) return "Henüz girilmedi, ilana bak";
  const groups = requirements.positions.map((p) => p.education);
  const levels = ILK_VE_USTU.filter((level) => groups.some((g) => g?.includes(level)));
  if (!levels.length) return "Bilgi bulunamadı, ilana bak";
  if (levels.length === ILK_VE_USTU.length) return "En az ilköğretim";
  // Yüksek lisans ayrıca istenmediğinden lisans kadrosunda yazılmaz.
  const names = levels.filter((level) => level !== "lisansustu" || !levels.includes("lisans")).map((level) => EDUCATION_LEVELS[level]);
  const text = names.map((name, i) => (i ? name.toLocaleLowerCase("tr") : name)).join(", ");
  return groups.includes(null) ? `${text}; bazı kadrolar için ilana bak` : text;
}
