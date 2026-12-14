import type { Metadata } from "next";
import { Fresh } from "@/components/auth/fresh";
import { AdminGate } from "@/components/admin/ui";
import { InvitesPage } from "@/components/admin/invites";

export const metadata: Metadata = { title: "Kapalı deneme" };

export default function Page() {
  return (
    <Fresh>
      <AdminGate>
        <InvitesPage />
      </AdminGate>
    </Fresh>
  );
}
