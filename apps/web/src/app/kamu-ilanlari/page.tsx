import type { Metadata } from "next";
import { PublicJobsPage } from "@/components/public-jobs";

export const metadata: Metadata = {
  title: "Kamu İşe Alım İlanları",
  description: "Kariyer Kapısı'nda yayımlanan güncel kamu işe alım ilanları.",
};

export default function Page() {
  return <PublicJobsPage />;
}
