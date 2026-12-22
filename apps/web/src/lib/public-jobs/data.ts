import type { PublicJob } from "@lisansustu/core";
import { createClient } from "@/lib/supabase/client";

export type PublicJobsResult = { jobs: PublicJob[]; error?: undefined } | { jobs?: undefined; error: string };

/** Güncel kamu ilanlarını üyenin oturumuyla sitenin sunucusundan ister (tarayıcı Kariyer Kapısı'na gitmez). */
export async function listPublicJobs(): Promise<PublicJobsResult> {
  const { data } = await createClient().auth.getSession();
  const response = await fetch("/api/kamu-ilanlari", { headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
  return response.json();
}
