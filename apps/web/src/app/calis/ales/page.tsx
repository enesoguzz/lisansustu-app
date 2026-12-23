import type { Metadata } from "next";
import { ExamPage } from "@/components/study/exam-page";

export const metadata: Metadata = {
  title: "ALES çalış",
  description: "ALES için adım adım çözümlü sayısal problemler ve sözcük bilgisi alıştırmaları.",
};

export default function Page() {
  return <ExamPage id="ales" />;
}
