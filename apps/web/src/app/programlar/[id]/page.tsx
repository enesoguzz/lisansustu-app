import type { Metadata } from "next";
import { Suspense } from "react";
import { Fresh } from "@/components/auth/fresh";
import { AccessGate } from "@/components/catalog/access-gate";
import { ListingDetail } from "@/components/catalog/listing-detail";

export const metadata: Metadata = { title: "İlan" };

// İlanlar tarayıcıda, üyenin oturumuyla okunur; sayfa yalnızca adresteki kimliği iletir.
export default function Page({ params }: PageProps<"/programlar/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-96 max-w-5xl animate-pulse rounded-3xl bg-navy-soft" role="status" aria-label="Yükleniyor" />}>
      <Listing params={params} />
    </Suspense>
  );
}

async function Listing({ params }: { params: PageProps<"/programlar/[id]">["params"] }) {
  const { id } = await params;
  return (
    <Fresh>
      <AccessGate>
        <ListingDetail id={id} />
      </AccessGate>
    </Fresh>
  );
}
