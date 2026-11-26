// Loads what each user needs reminding about and sends the morning email.
// The wording and the "is it due today" rules are in reminders.ts (pure, tested).
import "server-only";
import { db } from "./db";
import { DEMO_EMAIL } from "./demo";
import { needsFollowUp } from "./domain";
import { sendEmail, type SendResult } from "./mailer";
import { buildReminderEmail, followUpDueToday, jakartaDate, type DigestFollowUp, type DigestInterview, type ReminderEmail } from "./reminders";
import { signUnsubscribeToken } from "./token";
import { DICTIONARIES } from "@/i18n/dictionaries";
import { DEFAULT_LOCALE, INTL_LOCALE, isLocale } from "@/i18n/config";
import { dayStart, zoneOf } from "./time-zone";

const DAY_MS = 24 * 60 * 60 * 1000;

type ReminderUser = { id: string; name: string; email: string; followUpDays: number; reminderLocale: string; timeZone: string | null };

const USER_FIELDS = { id: true, name: true, email: true, followUpDays: true, reminderLocale: true, timeZone: true } as const;

/** Public base URL for links in emails: APP_URL behind a proxy, else the origin the request came in on. */
export function appBaseUrl(requestOrigin: string) {
  return (process.env.APP_URL?.trim() || requestOrigin).replace(/\/+$/, "");
}

/**
 * Interviews and follow-ups to put in one user's email.
 * "daily": interviews today and tomorrow, follow-ups that came due today (then weekly).
 * "preview": everything coming up in the next week and every follow-up currently due.
 */
async function itemsFor(user: ReminderUser, now: Date, mode: "daily" | "preview") {
  const timeZone = zoneOf(user.timeZone);
  // End of tomorrow in the user's zone (+50h then back to that day's start, safe across DST).
  const until = mode === "daily" ? dayStart(new Date(dayStart(now, timeZone).getTime() + 50 * 3_600_000), timeZone) : new Date(now.getTime() + 7 * DAY_MS);
  const [activities, applied] = await Promise.all([
    db.activity.findMany({
      where: {
        type: "INTERVIEW",
        scheduledAt: { gte: now, lt: until },
        application: { userId: user.id, status: { not: "REJECTED" } },
      },
      orderBy: { scheduledAt: "asc" },
      take: 20,
      select: { message: true, scheduledAt: true, application: { select: { id: true, company: true, role: true } } },
    }),
    db.application.findMany({
      where: { userId: user.id, status: "APPLIED" },
      orderBy: { updatedAt: "asc" },
      select: { id: true, company: true, role: true, status: true, appliedAt: true, updatedAt: true },
    }),
  ]);

  const interviews: DigestInterview[] = activities.map((a) => ({
    applicationId: a.application.id,
    company: a.application.company,
    role: a.application.role,
    scheduledAt: a.scheduledAt!,
    note: a.message || undefined,
  }));

  const followUps: DigestFollowUp[] = [];
  for (const app of applied) {
    const days =
      mode === "daily"
        ? followUpDueToday(app.updatedAt, now, user.followUpDays, timeZone)
        : needsFollowUp(app, now, user.followUpDays)
          ? Math.floor((now.getTime() - app.updatedAt.getTime()) / DAY_MS)
          : null;
    if (days !== null) followUps.push({ applicationId: app.id, company: app.company, role: app.role, days });
  }
  return { interviews, followUps: followUps.slice(0, 15) };
}

async function composeFor(user: ReminderUser, now: Date, baseUrl: string, mode: "daily" | "preview") {
  const locale = isLocale(user.reminderLocale) ? user.reminderLocale : DEFAULT_LOCALE;
  const copy = DICTIONARIES[locale].reminders.email;
  const token = encodeURIComponent(await signUnsubscribeToken(user.id));
  const unsubscribe = {
    page: `${baseUrl}/reminders/unsubscribe?token=${token}`,
    oneClick: `${baseUrl}/api/reminders/unsubscribe?token=${token}`,
  };
  const items = await itemsFor(user, now, mode);
  const email = buildReminderEmail({ copy, intl: INTL_LOCALE[locale], timeZone: zoneOf(user.timeZone), name: user.name, ...items, appUrl: baseUrl, unsubscribeUrl: unsubscribe.page, now });
  return { email, copy, unsubscribe };
}

function send(user: ReminderUser, email: ReminderEmail, unsubscribe: { oneClick: string }) {
  return sendEmail({
    to: user.email,
    ...email,
    // One-click unsubscribe (RFC 8058) for mail apps that show their own button.
    headers: {
      "List-Unsubscribe": `<${unsubscribe.oneClick}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}

export type RunSummary = { checked: number; sent: number; nothingToSend: number; failed: number };

/**
 * The morning run, called by the cron route. Each user is claimed for today's
 * date before anything is sent, so overlapping or repeated runs never send twice.
 */
export async function sendDailyReminders(baseUrl: string, now = new Date()): Promise<RunSummary> {
  const today = jakartaDate(now);
  const summary: RunSummary = { checked: 0, sent: 0, nothingToSend: 0, failed: 0 };
  const users = await db.user.findMany({
    // The shared demo account's address is not a real inbox, and an unverified one may not be the user's.
    where: {
      emailReminders: true,
      emailVerifiedAt: { not: null },
      email: { not: DEMO_EMAIL },
      OR: [{ reminderSentOn: null }, { reminderSentOn: { not: today } }],
    },
    select: USER_FIELDS,
  });

  for (const user of users) {
    const claimed = await db.user.updateMany({
      where: { id: user.id, emailReminders: true, OR: [{ reminderSentOn: null }, { reminderSentOn: { not: today } }] },
      data: { reminderSentOn: today },
    });
    if (claimed.count === 0) continue;
    summary.checked++;

    try {
      const { email, unsubscribe } = await composeFor(user, now, baseUrl, "daily");
      if (!email) {
        summary.nothingToSend++;
        continue;
      }
      const result = await send(user, email, unsubscribe);
      if (result.ok) summary.sent++;
      else {
        summary.failed++;
        console.error(`[reminders] ${user.id}: ${result.error}`);
      }
    } catch (error) {
      summary.failed++;
      console.error(`[reminders] ${user.id}:`, error);
    }
  }
  return summary;
}

/** "Send a test email" from Settings: the real email with this week's items, or a short note that reminders are on. */
export async function sendTestReminder(userId: string, baseUrl: string, now = new Date()): Promise<SendResult> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: USER_FIELDS });
  const { email, copy, unsubscribe } = await composeFor(user, now, baseUrl, "preview");
  const message: ReminderEmail = email
    ? { ...email, subject: `${copy.testSubject}: ${email.subject}` }
    : {
        subject: copy.testSubject,
        text: `${copy.greeting(user.name)}\n\n${copy.testNothing}\n\n${copy.open}: ${baseUrl}/dashboard`,
        html: `<p>${escapeText(copy.greeting(user.name))}</p><p>${escapeText(copy.testNothing)}</p><p><a href="${escapeText(`${baseUrl}/dashboard`)}">${escapeText(copy.open)}</a></p>`,
      };
  return send(user, message, unsubscribe);
}

const escapeText = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Turns reminders off for the user a "Turn off reminders" link was made for. */
export async function turnOffReminders(userId: string) {
  await db.user.updateMany({ where: { id: userId }, data: { emailReminders: false } });
}
