// CV versions: upload checks, the download file name, and response rate per CV.
// Pure (no database or framework imports) so it is unit-tested directly.

import type { Status } from "./domain";

export const RESUME_MAX_BYTES = 2 * 1024 * 1024;
export const RESUME_NAME_MAX = 60;

export type ResumeFileError = "missing" | "tooBig" | "notPdf";

/**
 * Accepts only real PDFs: the file must start with the "%PDF-" signature,
 * whatever its name or the type the browser claims.
 */
export function checkResumeFile(bytes: Uint8Array): ResumeFileError | null {
  if (bytes.length === 0) return "missing";
  if (bytes.length > RESUME_MAX_BYTES) return "tooBig";
  // Some generators put a few bytes (BOM, whitespace) before the header; PDF readers allow up to 1 KB.
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  return head.includes("%PDF-") ? null : "notPdf";
}

/** The name the user sees in lists, from what they typed or else the file name. */
export function resumeDisplayName(typed: unknown, fileName: string) {
  const text = typeof typed === "string" ? typed.replace(/\s+/g, " ").trim() : "";
  const fallback = fileName.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return (text || fallback || "CV").slice(0, RESUME_NAME_MAX).trim();
}

/** A safe .pdf file name for Content-Disposition (ASCII fallback plus the UTF-8 original). */
export function contentDisposition(fileName: string) {
  const base = fileName.replace(/\.pdf$/i, "").replace(/[\u0000-\u001f\u007f"\/]/g, "").trim().slice(0, 100) || "CV";
  const ascii = base.replace(/[^\x20-\x7e]/g, "_");
  return `attachment; filename="${ascii}.pdf"; filename*=UTF-8''${encodeURIComponent(`${base}.pdf`)}`;
}

export type ResumeStat = { sent: number; responded: number; interviews: number; responseRate: number; interviewRate: number };

const pct = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 100));

/** Funnel per CV id, counted like the dashboard KPIs (wishlist isn't sent yet). */
export function resumeStats(apps: { status: Status; resumeId: string | null }[]): Map<string, ResumeStat> {
  const stats = new Map<string, ResumeStat>();
  for (const app of apps) {
    if (!app.resumeId || app.status === "WISHLIST") continue;
    const row = stats.get(app.resumeId) ?? { sent: 0, responded: 0, interviews: 0, responseRate: 0, interviewRate: 0 };
    row.sent++;
    if (app.status !== "APPLIED") row.responded++;
    if (app.status === "INTERVIEW" || app.status === "OFFER") row.interviews++;
    stats.set(app.resumeId, row);
  }
  for (const row of stats.values()) {
    row.responseRate = pct(row.responded, row.sent);
    row.interviewRate = pct(row.interviews, row.sent);
  }
  return stats;
}
