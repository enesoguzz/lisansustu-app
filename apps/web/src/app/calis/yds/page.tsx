import type { Metadata } from "next";
import { ExamPage } from "@/components/study/exam-page";

export const metadata: Metadata = {
  title: "YDS çalış",
  description: "YDS için kelime kartları, testler, boşluk doldurma ve eşleştirme.",
};

export default function Page() {
  return <ExamPage id="yds" />;
}
