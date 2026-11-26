"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { createSession, deleteSession } from "@/lib/session";
import { isPwnedPassword } from "@/lib/pwned";
import { processAvatar } from "@/lib/avatar";
import { PLAN_INFO, PLAN_SWITCH_ENABLED, isPlan } from "@/lib/plans";
import { fieldErrors, formValues, type FormState } from "@/lib/validation";
import { getI18n, getSchemas } from "@/i18n/server";
import { isDemoAccount } from "@/lib/demo";
import { isTimeZone } from "@/lib/time-zone";
import { clearLoginFailures, loginLockRemaining, recordLoginFailure } from "@/lib/login-throttle";
import { minutesLeft } from "@/lib/rate-limit";
import { lastAuthTokenAt } from "@/lib/auth-token-store";
import { resendWait } from "@/lib/auth-token";
import { sendAuthLink } from "@/lib/auth-mail";
import type { Dictionary } from "@/i18n/dictionaries";

/**
 * Checks the password typed to confirm a sensitive change. Wrong guesses count
 * toward the same lock as the sign-in form, so Settings is no easier to guess through.
 * Returns an error message, or null when the password is right.
 */
async function checkCurrentPassword(t: Dictionary, email: string, hash: string, typed: string | undefined) {
  const locked = await loginLockRemaining(email);
  if (locked > 0) return t.auth.tooManyAttempts(minutesLeft(locked));
  if (await bcrypt.compare(typed ?? "", hash)) {
    await clearLoginFailures(email);
    return null;
  }
  await recordLoginFailure(email);
  const nowLocked = await loginLockRemaining(email);
  return nowLocked > 0 ? t.auth.tooManyAttempts(minutesLeft(nowLocked)) : t.settings.wrongPassword;
}

export async function updateProfile(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t, ProfileSchema }] = await Promise.all([requireUser(), getSchemas()]);
  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  await db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } });
  // The name appears in the header of every signed-in page.
  revalidatePath("/", "layout");
  return { ok: true, message: t.profile.saved };
}

export async function updatePreferences(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t, PreferencesSchema }] = await Promise.all([requireUser(), getSchemas()]);
  const parsed = PreferencesSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  await db.user.update({ where: { id: user.id }, data: { followUpDays: parsed.data.followUpDays } });
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  return { ok: true, message: t.settings.saved };
}

/** The time zone chosen in Settings: interview times, the calendar and reminder days follow it. */
export async function updateTimeZone(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  // The demo account is shared: one visitor's zone must not move everyone's times.
  if (isDemoAccount(user.email)) return { errors: { timeZone: [t.settings.demoLocked] } };
  const timeZone = formData.get("timeZone");
  if (!isTimeZone(timeZone)) return { errors: { timeZone: [t.settings.timeZoneInvalid] } };

  await db.user.update({ where: { id: user.id }, data: { timeZone } });
  revalidatePath("/", "layout");
  return { ok: true, message: t.settings.saved };
}

/**
 * The zone the browser reports, saved once for accounts that have none yet
 * (new sign-ups, Google sign-ins, accounts from before time zones). Never
 * overrides a zone the user picked.
 */
export async function detectTimeZone(timeZone: string) {
  const user = await requireUser();
  if (user.timeZone || isDemoAccount(user.email) || !isTimeZone(timeZone)) return false;
  const { count } = await db.user.updateMany({ where: { id: user.id, timeZone: null }, data: { timeZone } });
  return count > 0;
}

/** Changes the password, or sets a first one for accounts created with Google. */
export async function changePassword(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t, PasswordSchema }] = await Promise.all([requireUser(), getSchemas()]);
  if (isDemoAccount(user.email)) return { errors: { currentPassword: [t.settings.demoLocked] } };
  const parsed = PasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { passwordHash } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (passwordHash) {
    const wrong = await checkCurrentPassword(t, user.email, passwordHash, parsed.data.currentPassword);
    if (wrong) return { errors: { currentPassword: [wrong] } };
  }
  if (await isPwnedPassword(parsed.data.newPassword)) {
    return { errors: { newPassword: [t.validation.passwordBreached] } };
  }

  // A new password signs out every other device; this one gets a fresh session.
  const { sessionVersion } = await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 10), sessionVersion: { increment: 1 } },
    select: { sessionVersion: true },
  });
  await createSession(user.id, sessionVersion);
  revalidatePath("/settings");
  return { ok: true, message: passwordHash ? t.settings.passwordChanged : t.settings.passwordCreated };
}

/**
 * First step of an email change: emails a confirmation link to the new address.
 * The account keeps its current email until that link is opened (/confirm-email-change),
 * so a typo can't lock anyone out and nobody can claim an address they don't read.
 */
export async function requestEmailChange(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t, EmailChangeSchema }] = await Promise.all([requireUser(), getSchemas()]);
  if (isDemoAccount(user.email)) return { errors: { newEmail: [t.settings.demoLocked] } };
  const parsed = EmailChangeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };
  const { newEmail } = parsed.data;
  const values = { newEmail };

  if (newEmail === user.email) return { errors: { newEmail: [t.settings.sameEmail] }, values };
  const { passwordHash } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (passwordHash) {
    const wrong = await checkCurrentPassword(t, user.email, passwordHash, parsed.data.currentPassword);
    if (wrong) return { errors: { currentPassword: [wrong] }, values };
  }
  const taken = await db.user.findUnique({ where: { email: newEmail }, select: { id: true } });
  if (taken) return { errors: { newEmail: [t.settings.emailTaken] }, values };

  const wait = resendWait(await lastAuthTokenAt(user.id, "CHANGE_EMAIL"));
  if (wait > 0) return { message: t.settings.emailWait(Math.ceil(wait / 1000)), values };

  await db.user.update({ where: { id: user.id }, data: { pendingEmail: newEmail } });
  const sent = await sendAuthLink("change", user, newEmail);
  revalidatePath("/settings");
  return sent ? { ok: true, message: t.settings.emailLinkSent(newEmail) } : { message: t.settings.emailLinkFailed, values };
}

/** Drops a pending email change: the link already sent stops working. */
export async function cancelEmailChange(): Promise<FormState> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  await db.$transaction([
    db.authToken.deleteMany({ where: { userId: user.id, purpose: "CHANGE_EMAIL" } }),
    db.user.update({ where: { id: user.id }, data: { pendingEmail: null } }),
  ]);
  revalidatePath("/settings");
  return { ok: true, message: t.settings.emailChangeCancelled };
}

/** Uploads a new profile photo, or removes it when submitted with intent=remove. */
export async function updateAvatar(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  if (isDemoAccount(user.email)) return { errors: { photo: [t.settings.demoLocked] } };
  if (formData.get("intent") === "remove") {
    await db.avatar.deleteMany({ where: { userId: user.id } });
    revalidatePath("/", "layout");
    return { ok: true, message: t.profile.photoRemoved };
  }

  const file = formData.get("photo");
  if (!(file instanceof File)) return { errors: { photo: [t.profile.photoMissing] } };

  const result = await processAvatar(file);
  if (!result.ok) {
    const messages = {
      missing: t.profile.photoMissing,
      tooBig: t.profile.photoTooBig,
      format: t.profile.photoFormat,
      unreadable: t.profile.photoUnreadable,
    };
    return { errors: { photo: [messages[result.error]] } };
  }

  await db.avatar.upsert({
    where: { userId: user.id },
    create: { userId: user.id, data: result.data },
    update: { data: result.data },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: t.profile.photoUpdated };
}

/**
 * Switches plan. There is no payment provider yet, so this only works in
 * development (for testing limits and badges); production shows "coming soon".
 */
export async function changePlan(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  if (!PLAN_SWITCH_ENABLED) return { message: t.plans.paymentsSoon };

  const plan = formData.get("plan");
  if (!isPlan(plan)) return { message: t.plans.unknown };

  await db.user.update({ where: { id: user.id }, data: { plan } });
  revalidatePath("/", "layout");
  return { ok: true, message: t.plans.switched(PLAN_INFO[plan].label) };
}

/** Revokes every session of this account, including this one, by bumping its session version. */
export async function signOutEverywhere() {
  const user = await requireUser();
  // Would sign out every visitor trying the demo.
  if (isDemoAccount(user.email)) redirect("/settings");
  await db.user.update({ where: { id: user.id }, data: { sessionVersion: { increment: 1 } } });
  await deleteSession();
  redirect("/login");
}

/** Permanently deletes the account and all its data (applications cascade). */
export async function deleteAccount(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  if (isDemoAccount(user.email)) return { errors: { confirmEmail: [t.settings.demoLocked] } };
  const typed = String(formData.get("confirmEmail") ?? "").trim().toLowerCase();
  if (typed !== user.email) {
    return { errors: { confirmEmail: [t.settings.emailMismatch] } };
  }

  await db.user.delete({ where: { id: user.id } });
  await deleteSession();
  redirect("/");
}
