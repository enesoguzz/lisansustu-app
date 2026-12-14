import type { Metadata } from "next";
import { Fresh } from "@/components/auth/fresh";
import { AccessGate } from "@/components/catalog/access-gate";
import { ProgramsPage } from "@/components/catalog/programs";

export const metadata: Metadata = { title: "Programlar" };

export default function Page() {
  return (
    <Fresh>
      <AccessGate>
        <ProgramsPage />
      </AccessGate>
    </Fresh>
  );
}
