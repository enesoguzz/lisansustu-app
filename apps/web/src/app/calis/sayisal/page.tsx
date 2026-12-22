import type { Metadata } from "next";
import { NumericPage } from "@/components/study/numeric-page";

export const metadata: Metadata = {
  title: "ALES sayısal alıştırmalar",
  description: "Yüzde, oran-orantı, yaş, işçi, hız, karışım, kâr-zarar ve ortalama problemleri; adım adım çözümleriyle.",
};

export default function Page() {
  return <NumericPage />;
}
