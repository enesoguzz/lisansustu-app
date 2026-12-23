import type { StudyExam } from "@lisansustu/core";

export type ExamId = "yds" | "ales" | "yokdil";

export interface ExamInfo {
  id: ExamId;
  name: string;
  /** Sınav seçme ekranındaki kısa tanıtım. */
  summary: string;
  lead: string;
  facts: { label: string; value: string }[];
  /** Hangi sınavın kelime listeleri gösterilir. YÖKDİL, YDS'nin İngilizce akademik listelerini paylaşır. */
  lists: StudyExam;
  numeric: boolean;
  /** Sınav Hazırlık sayfasında bu sınavı anlatan bölüm. */
  guide: string;
}

export const EXAMS: ExamInfo[] = [
  {
    id: "yds",
    name: "YDS",
    summary: "Yabancı dil sınavı. Kelime kartları, testler ve boşluk doldurma.",
    lead: "Kelime bilgisi sınavın her bölümünde işine yarar. Bir liste seç, istediğin yöntemle çalış.",
    facts: [
      { label: "Soru", value: "80" },
      { label: "Süre", value: "180 dakika" },
    ],
    lists: "YDS",
    numeric: false,
    guide: "/hazirlik#dil",
  },
  {
    id: "ales",
    name: "ALES",
    summary: "Lisansüstü giriş sınavı. Sayısal problemler ve sözcük bilgisi.",
    lead: "Sayısalda problem çöz, sözelde sözcük dağarcığını genişlet.",
    facts: [
      { label: "Soru", value: "50 sayısal, 50 sözel" },
      { label: "Süre", value: "150 dakika" },
      { label: "Geçerlilik", value: "5 yıl" },
    ],
    lists: "ALES",
    numeric: true,
    guide: "/hazirlik#ales",
  },
  {
    id: "yokdil",
    name: "YÖKDİL",
    summary: "Alanına göre yabancı dil sınavı: fen, sağlık ve sosyal bilimler.",
    lead: "Metinler alanına göre değişir, akademik kelimeler ortaktır. YDS ile aynı İngilizce listelerle çalışabilirsin.",
    facts: [
      { label: "Soru", value: "80" },
      { label: "Süre", value: "180 dakika" },
      { label: "Alanlar", value: "Fen, sağlık, sosyal" },
    ],
    lists: "YDS",
    numeric: false,
    guide: "/hazirlik#dil",
  },
];

export const examHref = (id: ExamId) => `/calis/${id}`;

export function findExam(id: string | null): ExamInfo | undefined {
  return EXAMS.find((e) => e.id === id);
}

/** Bir listeden ya da alıştırmadan dönülecek sınav: içerik seçili sınavda da varsa o, yoksa içeriğin kendi sınavı. */
export function examFor(content: StudyExam, chosen: ExamInfo | undefined): ExamInfo {
  return chosen?.lists === content ? chosen : EXAMS.find((e) => e.name === content)!;
}
