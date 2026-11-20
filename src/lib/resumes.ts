// CV versions: upload checks, the download file name, and how each CV performs.
// Pure (no database or framework imports) so it is unit-tested directly.

import { STATUS_META, type Status } from "./domain";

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

/** Below this many sent applications a CV's rates are shown but not compared. */
export const RESUME_MIN_SAMPLE = 5;

export type ResumeStat = {
  sent: number;
  /** Any answer: interview, offer or rejection (the dashboard's definition). */
  responded: number;
  /** Reached interview (or got an offer). */
  interviews: number;
  offers: number;
  rejected: number;
  /** Sent and still on Applied. */
  waiting: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  /** Median whole days from sending to the first answer, null when no answer has a date. */
  replyDays: number | null;
  /** Enough sent applications to compare with other CVs. */
  reliable: boolean;
};

export type ResumeApp = {
  status: Status;
  resumeId: string | null;
  /** When it was sent (appliedAt, else created). */
  sentAt?: Date | null;
  /** First answer from the company, see firstReplyAt. */
  repliedAt?: Date | null;
};

const pct = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 100));
const DAY_MS = 86_400_000;

function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/** Funnel numbers for a group of applications (wishlist isn't sent yet, so it doesn't count). */
export function funnel(apps: ResumeApp[]): ResumeStat {
  const row = { sent: 0, responded: 0, interviews: 0, offers: 0, rejected: 0, waiting: 0 };
  const days: number[] = [];
  for (const app of apps) {
    if (app.status === "WISHLIST") continue;
    row.sent++;
    if (app.status === "APPLIED") row.waiting++;
    else row.responded++;
    if (app.status === "INTERVIEW" || app.status === "OFFER") row.interviews++;
    if (app.status === "OFFER") row.offers++;
    if (app.status === "REJECTED") row.rejected++;
    if (app.status !== "APPLIED" && app.sentAt && app.repliedAt && app.repliedAt >= app.sentAt) {
      days.push(Math.round((app.repliedAt.getTime() - app.sentAt.getTime()) / DAY_MS));
    }
  }
  return {
    ...row,
    responseRate: pct(row.responded, row.sent),
    interviewRate: pct(row.interviews, row.sent),
    offerRate: pct(row.offers, row.sent),
    replyDays: median(days),
    reliable: row.sent >= RESUME_MIN_SAMPLE,
  };
}

/** Funnel per CV id, for CVs that were sent at least once. */
export function resumeStats(apps: ResumeApp[]): Map<string, ResumeStat> {
  const groups = new Map<string, ResumeApp[]>();
  for (const app of apps) {
    if (!app.resumeId || app.status === "WISHLIST") continue;
    groups.set(app.resumeId, [...(groups.get(app.resumeId) ?? []), app]);
  }
  return new Map([...groups].map(([id, group]) => [id, funnel(group)]));
}

type ActivityLike = { type: string; message: string; createdAt: Date };

/**
 * When the company first answered: the first interview scheduled, or the first
 * status change to Interview, Offer or Rejected, on or after the day it was sent.
 */
export function firstReplyAt(sentAt: Date, activities: ActivityLike[]): Date | null {
  const from = sentAt.getTime() - DAY_MS;
  const replies = activities
    .filter((a) => a.createdAt.getTime() >= from)
    .filter((a) => {
      if (a.type === "INTERVIEW") return true;
      if (a.type !== "STATUS_CHANGED") return false;
      const to = a.message.split("→").at(-1)?.trim();
      return to === STATUS_META.INTERVIEW.label || to === STATUS_META.OFFER.label || to === STATUS_META.REJECTED.label;
    })
    .map((a) => a.createdAt.getTime());
  return replies.length ? new Date(Math.min(...replies)) : null;
}

export type ResumeHighlight =
  /** The CV that gets the most interviews, with enough data, against all sent applications. */
  | { kind: "best"; id: string; rate: number; overall: number; runnerUp: { id: string; rate: number } | null }
  /** No CV has been sent often enough yet. */
  | { kind: "notEnough"; needed: number };

/** The one-line takeaway shown to every plan. Ranked by interview rate: getting past screening is what a CV does. */
export function resumeHighlight(stats: Map<string, ResumeStat>, overall: ResumeStat): ResumeHighlight {
  const ranked = [...stats]
    .filter(([, s]) => s.reliable)
    .sort(([, a], [, b]) => b.interviewRate - a.interviewRate || b.responseRate - a.responseRate || b.sent - a.sent);
  if (!ranked.length) {
    const most = Math.max(0, ...[...stats.values()].map((s) => s.sent));
    return { kind: "notEnough", needed: RESUME_MIN_SAMPLE - most };
  }
  const [id, best] = ranked[0];
  const second = ranked[1];
  return { kind: "best", id, rate: best.interviewRate, overall: overall.interviewRate, runnerUp: second ? { id: second[0], rate: second[1].interviewRate } : null };
}
