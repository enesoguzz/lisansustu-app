import type { Metadata } from "next";
import { ExamPicker } from "@/components/study/exam-choice";

export const metadata: Metadata = { title: "Sınavını seç" };

export default function Page() {
  return <ExamPicker />;
}
