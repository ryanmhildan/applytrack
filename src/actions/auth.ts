"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";
import { clearLoginFailures, loginLockRemaining, recordLoginFailure, takeResetSlot } from "@/lib/login-throttle";
import { consumeAuthToken, lastAuthTokenAt, peekAuthToken } from "@/lib/auth-token-store";
import { resendWait } from "@/lib/auth-token";
import { sendAuthLink } from "@/lib/auth-mail";
import { requireUser } from "@/lib/dal";
import { demoPassword, isDemoAccount } from "@/lib/demo";
import { minutesLeft } from "@/lib/rate-limit";
import { isPwnedPassword } from "@/lib/pwned";
import { nextPathOr } from "@/lib/return-to";
import { fieldErrors, formValues, type FormState } from "@/lib/validation";
import { getSchemas } from "@/i18n/server";

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const { t, SignupSchema } = await getSchemas();
  const parsed = SignupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  const { name, email, password } = parsed.data;
  // The demo address is reserved, even where the demo account doesn't exist.
  const existing = isDemoAccount(email) || (await db.user.findUnique({ where: { email }, select: { id: true } }));
  if (existing) return { errors: { email: [t.auth.emailTaken] }, values: formValues(formData) };
  if (await isPwnedPassword(password)) {
    return { errors: { password: [t.validation.passwordBreached] }, values: formValues(formData) };
  }

  const user = await db.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10) },
    select: { id: true, name: true, email: true, sessionVersion: true },
  });
  // The account works right away; the link only proves the address (a banner asks until then).
  await sendAuthLink("verify", user);
  await createSession(user.id, user.sessionVersion);
  redirect("/dashboard");
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const { t, LoginSchema } = await getSchemas();
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  const { email, password } = parsed.data;
  // Locked out after too many failures: refuse before even checking the password.
  const locked = await loginLockRemaining(email);
  if (locked > 0) return { message: t.auth.tooManyAttempts(minutesLeft(locked)), values: formValues(formData) };

  // Demo off here (DEMO_MODE=off, or private without DEMO_PASSWORD): an old demo
  // account, if any, must not open with a password it was seeded with before.
  const user = isDemoAccount(email) && !demoPassword() ? null : await db.user.findUnique({ where: { email } });
  // Same message for unknown email, wrong password and Google-only accounts
  // (no password set): don't leak which accounts exist or how they sign in.
  const valid = user?.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !valid) {
    await recordLoginFailure(email);
    // This failure may have been the one that triggered the lock.
    const nowLocked = await loginLockRemaining(email);
    return {
      message: nowLocked > 0 ? t.auth.tooManyAttempts(minutesLeft(nowLocked)) : t.auth.invalidCredentials,
      values: formValues(formData),
    };
  }

  await clearLoginFailures(email);
  await createSession(user.id, user.sessionVersion);
  redirect(nextPathOr(formData.get("next")));
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

/**
 * "Forgot password": emails a reset link. The answer is the same whether or not the
 * email has an account, so the form can't be used to find out who is registered.
 */
export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const { t, ForgotPasswordSchema } = await getSchemas();
  const parsed = ForgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  const { email } = parsed.data;
  const wait = await takeResetSlot(email);
  if (wait > 0) return { message: t.auth.forgot.tooMany(minutesLeft(wait)), values: formValues(formData) };

  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, email: true } });
  // The shared demo account's password is public and fixed: it has nothing to reset.
  if (user && !isDemoAccount(user.email)) await sendAuthLink("reset", user);
  return { ok: true, message: t.auth.forgot.sent(email) };
}

/**
 * Sets a new password from a reset link, then signs the user in. Every other session
 * ends, and the address counts as verified: the link could only be opened from that inbox.
 */
export async function resetPassword(_: FormState, formData: FormData): Promise<FormState> {
  const { t, ResetPasswordSchema } = await getSchemas();
  const parsed = ResetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { token, newPassword } = parsed.data;
  if (!(await peekAuthToken(token, "RESET_PASSWORD"))) return { message: t.auth.reset.invalid };
  if (await isPwnedPassword(newPassword)) return { errors: { newPassword: [t.validation.passwordBreached] } };

  const owner = await consumeAuthToken(token, "RESET_PASSWORD");
  if (!owner) return { message: t.auth.reset.invalid };

  const current = await db.user.findUniqueOrThrow({ where: { id: owner.id }, select: { emailVerifiedAt: true } });
  const user = await db.user.update({
    where: { id: owner.id },
    data: {
      passwordHash: await bcrypt.hash(newPassword, 10),
      sessionVersion: { increment: 1 },
      emailVerifiedAt: current.emailVerifiedAt ?? new Date(),
    },
    select: { id: true, email: true, sessionVersion: true },
  });
  // A verification link still waiting is no longer needed.
  await db.authToken.deleteMany({ where: { userId: user.id } });
  await clearLoginFailures(user.email);
  await createSession(user.id, user.sessionVersion);
  redirect("/dashboard");
}

/** "Send the link again" from the banner, at most once a minute. */
export async function resendVerification(): Promise<FormState> {
  const [user, { t }] = await Promise.all([requireUser(), getSchemas()]);
  if (user.emailVerifiedAt || isDemoAccount(user.email)) return { ok: true, message: t.auth.verify.already };

  const wait = resendWait(await lastAuthTokenAt(user.id, "VERIFY_EMAIL"));
  if (wait > 0) return { message: t.auth.verify.wait(Math.ceil(wait / 1000)) };

  const sent = await sendAuthLink("verify", user);
  return sent ? { ok: true, message: t.auth.verify.sent(user.email) } : { message: t.auth.verify.failed };
}
