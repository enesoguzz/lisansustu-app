import type { PublicJob } from "@lisansustu/core";

export type PublicJobsResult = { jobs: PublicJob[]; error?: undefined } | { jobs?: undefined; error: string };

/** Güncel kamu ilanlarını sitenin sunucusundan ister (tarayıcı Kariyer Kapısı'na gitmez). */
export async function listPublicJobs(): Promise<PublicJobsResult> {
  return (await fetch("/api/kamu-ilanlari")).json();
}
