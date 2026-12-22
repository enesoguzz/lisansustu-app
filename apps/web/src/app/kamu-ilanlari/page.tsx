import type { Metadata } from "next";
import { Fresh } from "@/components/auth/fresh";
import { AccessGate } from "@/components/catalog/access-gate";
import { PublicJobsPage } from "@/components/public-jobs";

export const metadata: Metadata = { title: "Kamu İşe Alım İlanları", robots: { index: false } };

export default function Page() {
  return (
    <Fresh>
      <AccessGate membersOnly>
        <PublicJobsPage />
      </AccessGate>
    </Fresh>
  );
}
