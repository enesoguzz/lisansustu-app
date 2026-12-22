import { cleanCandidate, hasCandidateInfo, type Candidate } from "@lisansustu/core";

const KEY = "kamu-aday";

/** Adayın bilgileri yalnızca bu tarayıcıda durur, sunucuya gönderilmez. */
export function loadCandidate(): Candidate {
  try {
    return cleanCandidate(JSON.parse(window.localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return {};
  }
}

/** Tarayıcı saklamaya izin vermiyorsa bilgiler sayfa açık kaldıkça geçerli olur. */
export function saveCandidate(candidate: Candidate): void {
  try {
    if (hasCandidateInfo(candidate)) window.localStorage.setItem(KEY, JSON.stringify(candidate));
    else window.localStorage.removeItem(KEY);
  } catch {}
}
