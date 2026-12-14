import type { Metadata } from "next";
import { Fresh } from "@/components/auth/fresh";
import { ScoresPage } from "@/components/catalog/scores-form";

export const metadata: Metadata = { title: "Puanlarım", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Fresh>
      <ScoresPage />
    </Fresh>
  );
}
