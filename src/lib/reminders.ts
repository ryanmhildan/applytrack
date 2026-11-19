// Daily reminder email: what to send and when. Pure (no database, network or
// framework imports) so it is unit-tested directly; reminder-run.ts does the I/O.
//
// Days are counted in Asia/Jakarta (UTC+7, no daylight saving): the email goes
// out around 07:00 WIB and talks about "today" and "tomorrow" there.

import type { Dictionary } from "@/i18n/dictionaries";

export const REMINDER_TIME_ZONE = "Asia/Jakarta";
const OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Follow-ups that stay unanswered come back once a week, not every morning. */
export const FOLLOW_UP_REPEAT_DAYS = 7;

/** Jakarta calendar date, "2026-11-19". */
export function jakartaDate(now: Date) {
  return new Date(now.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/** The instant Jakarta's current day started (00:00 WIB). */
export function jakartaDayStart(now: Date) {
  const shifted = now.getTime() + OFFSET_MS;
  return new Date(shifted - (shifted % DAY_MS) - OFFSET_MS);
}

/**
 * Days without news if an APPLIED application should be followed up today:
 * the day it reaches the user's threshold, then every week after. Otherwise null.
 * Counted in whole Jakarta days, so the hour it was last updated doesn't matter.
 */
export function followUpDueToday(updatedAt: Date, now: Date, afterDays: number): number | null {
  const days = Math.round((jakartaDayStart(now).getTime() - jakartaDayStart(updatedAt).getTime()) / DAY_MS);
  if (days < afterDays) return null;
  return (days - afterDays) % FOLLOW_UP_REPEAT_DAYS === 0 ? days : null;
}

export type DigestInterview = {
  applicationId: string;
  company: string;
  role: string;
  scheduledAt: Date;
  /** The interview note, e.g. "Interview: HR screening". */
  note?: string;
};

export type DigestFollowUp = {
  applicationId: string;
  company: string;
  role: string;
  days: number;
};

export type ReminderEmail = { subject: string; text: string; html: string };

type BuildInput = {
  copy: Dictionary["reminders"]["email"];
  /** Intl tag for dates, e.g. "id-ID". */
  intl: string;
  name: string;
  interviews: DigestInterview[];
  followUps: DigestFollowUp[];
  /** Absolute base URL of the app, without a trailing slash. */
  appUrl: string;
  unsubscribeUrl: string;
  now: Date;
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** The morning email, or null when there is nothing to remind about. */
export function buildReminderEmail(input: BuildInput): ReminderEmail | null {
  const { copy, interviews, followUps } = input;
  if (!interviews.length && !followUps.length) return null;

  const sorted = [...interviews].sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  const time = new Intl.DateTimeFormat(input.intl, { timeZone: REMINDER_TIME_ZONE, hour: "2-digit", minute: "2-digit" });
  const date = new Intl.DateTimeFormat(input.intl, { timeZone: REMINDER_TIME_ZONE, weekday: "long", day: "numeric", month: "long" });
  /** 0 = today, 1 = tomorrow, … in Jakarta days. */
  const dayOffset = (i: DigestInterview) => Math.round((jakartaDayStart(i.scheduledAt).getTime() - jakartaDayStart(input.now).getTime()) / DAY_MS);
  const dayLabel = (i: DigestInterview) => {
    const offset = dayOffset(i);
    return offset === 0 ? copy.today : offset === 1 ? copy.tomorrow : date.format(i.scheduledAt);
  };

  const first = sorted[0];
  const subject = !first
    ? copy.subjectFollowUps(followUps.length)
    : dayOffset(first) === 0
      ? copy.subjectInterviewToday(first.company)
      : dayOffset(first) === 1
        ? copy.subjectInterviewTomorrow(first.company)
        : copy.subjectInterviewOn(first.company, date.format(first.scheduledAt));

  const link = (id: string) => `${input.appUrl}/applications/${encodeURIComponent(id)}`;
  const interviewLine = (i: DigestInterview) => ({
    when: `${dayLabel(i)}, ${time.format(i.scheduledAt)} WIB`,
    title: `${i.role} · ${i.company}`,
    note: i.note,
    href: link(i.applicationId),
  });
  const followUpLine = (f: DigestFollowUp) => ({
    title: `${f.role} · ${f.company}`,
    when: copy.daysQuiet(f.days),
    href: link(f.applicationId),
  });

  // Plain-text part, for clients that don't render HTML.
  const text = [
    copy.greeting(input.name),
    "",
    copy.intro,
    ...(sorted.length
      ? ["", `${copy.interviews}:`, ...sorted.map(interviewLine).map((l) => `- ${l.when}: ${l.title}${l.note ? ` (${l.note})` : ""}\n  ${l.href}`)]
      : []),
    ...(followUps.length
      ? ["", `${copy.followUps}:`, ...followUps.map(followUpLine).map((l) => `- ${l.title}, ${l.when}\n  ${l.href}`), "", copy.followUpHint]
      : []),
    "",
    `${copy.open}: ${input.appUrl}/dashboard`,
    "",
    "--",
    copy.footer,
    `${copy.unsubscribe}: ${input.unsubscribeUrl}`,
  ].join("\n");

  const section = (title: string, rows: string) =>
    `<h2 style="margin:24px 0 8px;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#64748b">${escapeHtml(title)}</h2>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows}</table>`;
  const row = (href: string, title: string, detail: string) =>
    `<tr><td style="padding:10px 0;border-top:1px solid #e2e8f0">` +
    `<a href="${escapeHtml(href)}" style="color:#0f172a;font-weight:600;text-decoration:none">${escapeHtml(title)}</a>` +
    `<div style="margin-top:2px;font-size:13px;color:#475569">${escapeHtml(detail)}</div></td></tr>`;

  const html =
    `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;padding:28px">` +
    `<tr><td>` +
    `<p style="margin:0 0 20px;font-weight:700;font-size:16px">ApplyTrack</p>` +
    `<p style="margin:0 0 4px">${escapeHtml(copy.greeting(input.name))}</p>` +
    `<p style="margin:0;color:#334155">${escapeHtml(copy.intro)}</p>` +
    (sorted.length
      ? section(
          copy.interviews,
          sorted
            .map(interviewLine)
            .map((l) => row(l.href, l.title, l.note ? `${l.when} · ${l.note}` : l.when))
            .join(""),
        )
      : "") +
    (followUps.length
      ? section(copy.followUps, followUps.map(followUpLine).map((l) => row(l.href, l.title, l.when)).join("")) +
        `<p style="margin:8px 0 0;font-size:13px;color:#475569">${escapeHtml(copy.followUpHint)}</p>`
      : "") +
    `<p style="margin:28px 0 0"><a href="${escapeHtml(`${input.appUrl}/dashboard`)}" style="display:inline-block;background:#1b64a6;color:#ffffff;padding:10px 18px;border-radius:8px;font-weight:600;text-decoration:none">${escapeHtml(copy.open)}</a></p>` +
    `</td></tr></table>` +
    `<p style="max-width:560px;margin:16px auto 0;font-size:12px;color:#64748b">${escapeHtml(copy.footer)} ` +
    `<a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#64748b">${escapeHtml(copy.unsubscribe)}</a></p>` +
    `</td></tr></table></body></html>`;

  return { subject, text, html };
}
