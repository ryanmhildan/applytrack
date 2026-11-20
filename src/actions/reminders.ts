"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { appBaseUrl, sendTestReminder, turnOffReminders } from "@/lib/reminder-run";
import { verifyUnsubscribeToken } from "@/lib/token";
import type { FormState } from "@/lib/validation";
import { getI18n } from "@/i18n/server";
import { isDemoAccount } from "@/lib/demo";

const TEST_COOLDOWN_MS = 60_000;

async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Saves the reminder switch, and the current language for the emails. */
export async function updateReminders(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t, locale }] = await Promise.all([requireUser(), getI18n()]);
  await db.user.update({
    where: { id: user.id },
    data: { emailReminders: formData.get("emailReminders") === "on", reminderLocale: locale },
  });
  revalidatePath("/settings");
  return { ok: true, message: t.reminders.saved };
}

export async function sendReminderTest(): Promise<FormState> {
  const [user, { t, locale }] = await Promise.all([requireUser(), getI18n()]);
  // demo@applytrack.dev is not a real inbox.
  if (isDemoAccount(user.email)) return { message: t.settings.demoLocked };
  // Claim the cooldown first, so double clicks and scripts can't send a burst.
  const claimed = await db.user.updateMany({
    where: { id: user.id, OR: [{ reminderTestAt: null }, { reminderTestAt: { lt: new Date(Date.now() - TEST_COOLDOWN_MS) } }] },
    data: { reminderTestAt: new Date(), reminderLocale: locale },
  });
  if (claimed.count === 0) return { message: t.reminders.testTooSoon };

  const result = await sendTestReminder(user.id, appBaseUrl(await requestOrigin()));
  if (!result.ok) {
    console.error(`[reminders] test email for ${user.id}: ${result.error}`);
    return { message: t.reminders.testFailed };
  }
  return { ok: true, message: t.reminders.testSent(user.email) };
}

/** The confirm button on the page that "Turn off reminders" links open. */
export async function unsubscribeReminders(token: string): Promise<{ ok: boolean }> {
  const userId = await verifyUnsubscribeToken(token);
  if (!userId) return { ok: false };
  await turnOffReminders(userId);
  return { ok: true };
}
