// "Which job board actually answers me?": funnel rates per source. Pure, so it
// is unit-tested directly; the dashboard renders the result.
//
// Rates use the same definitions as the dashboard KPIs (computeStats): only
// applications past the wishlist count as sent, and a response is any move to
// Interview, Offer or Rejected.

import { detectJobSource, type JobSource } from "./job-sources";
import type { Status } from "./domain";

/** Below this many sent applications a source's rates are shown but not compared. */
export const MIN_SAMPLE = 5;

export type SourceKind = JobSource["kind"] | "unknown";

export type SourceStat = {
  /** Stable grouping key. */
  key: string;
  kind: SourceKind;
  /** Platform name, or the user's own text for "other" sources. Referral, website and unknown get UI labels. */
  name: string;
  /** For the logo: present for platforms. */
  source: JobSource | null;
  total: number;
  sent: number;
  responded: number;
  interviews: number;
  offers: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  /** Enough sent applications to compare with other sources. */
  reliable: boolean;
};

type AppLike = { status: Status; source: string | null; jobUrl: string | null };

const pct = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 100));

function groupOf(app: AppLike): { key: string; kind: SourceKind; name: string; source: JobSource | null } {
  const detected = detectJobSource(app.source, app.jobUrl);
  if (!detected) return { key: "unknown", kind: "unknown", name: "", source: null };
  switch (detected.kind) {
    case "platform":
      return { key: `platform:${detected.name}`, kind: "platform", name: detected.name, source: detected };
    // "Referral dari Budi" and "referensi teman" are the same channel.
    case "referral":
      return { key: "referral", kind: "referral", name: "", source: { kind: "referral", name: "" } };
    case "website":
      return { key: "website", kind: "website", name: "", source: { kind: "website", name: "" } };
    default:
      return { key: `other:${detected.name.toLowerCase()}`, kind: "other", name: detected.name, source: detected };
  }
}

/** One row per source, most-used first (sources with nothing sent yet last). */
export function sourceInsights(apps: AppLike[]): SourceStat[] {
  const groups = new Map<string, SourceStat>();
  for (const app of apps) {
    const g = groupOf(app);
    let row = groups.get(g.key);
    if (!row) {
      row = { ...g, total: 0, sent: 0, responded: 0, interviews: 0, offers: 0, responseRate: 0, interviewRate: 0, offerRate: 0, reliable: false };
      groups.set(g.key, row);
    }
    row.total++;
    if (app.status !== "WISHLIST") row.sent++;
    if (app.status === "INTERVIEW" || app.status === "OFFER" || app.status === "REJECTED") row.responded++;
    if (app.status === "INTERVIEW" || app.status === "OFFER") row.interviews++;
    if (app.status === "OFFER") row.offers++;
  }

  const rows = [...groups.values()].map((row) => ({
    ...row,
    responseRate: pct(row.responded, row.sent),
    interviewRate: pct(row.interviews, row.sent),
    offerRate: pct(row.offers, row.sent),
    reliable: row.sent >= MIN_SAMPLE,
  }));
  return rows.sort((a, b) => b.sent - a.sent || b.total - a.total || a.key.localeCompare(b.key));
}

export type Highlight =
  /** The best-answering source with enough data, compared with the user's overall response rate. */
  | { kind: "best"; best: SourceStat; overallRate: number; runnerUp: SourceStat | null }
  /** Not enough sent applications from any one known source yet. */
  | { kind: "notEnough"; needed: number };

/** The one-line takeaway shown to every plan. */
export function sourceHighlight(rows: SourceStat[]): Highlight {
  const known = rows.filter((r) => r.kind !== "unknown");
  const ranked = known
    .filter((r) => r.reliable)
    .sort((a, b) => b.responseRate - a.responseRate || b.sent - a.sent);
  if (!ranked.length) {
    const most = Math.max(0, ...known.map((r) => r.sent));
    return { kind: "notEnough", needed: MIN_SAMPLE - most };
  }
  const sent = rows.reduce((sum, r) => sum + r.sent, 0);
  const responded = rows.reduce((sum, r) => sum + r.responded, 0);
  return { kind: "best", best: ranked[0], overallRate: pct(responded, sent), runnerUp: ranked[1] ?? null };
}
