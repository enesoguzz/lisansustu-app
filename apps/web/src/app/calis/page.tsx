import type { Metadata } from "next";
import { StudyEntry } from "@/components/study/exam-choice";

export const metadata: Metadata = {
  title: "Sınavlara çalış",
  description: "YDS, ALES ve YÖKDİL için kelime kartları, testler, boşluk doldurma, eşleştirme ve sayısal alıştırmalar.",
};

export default function Page() {
  return <StudyEntry />;
}
