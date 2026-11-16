"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";
import { fieldErrors, formValues, type FormState } from "@/lib/validation";
import { getSchemas } from "@/i18n/server";

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const { t, SignupSchema } = await getSchemas();
  const parsed = SignupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  const { name, email, password } = parsed.data;
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return { errors: { email: [t.auth.emailTaken] }, values: formValues(formData) };

  const user = await db.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10) },
    select: { id: true },
  });
  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const { t, LoginSchema } = await getSchemas();
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  const { email, password } = parsed.data;
  const user = await db.user.findUnique({ where: { email } });
  // Same message for unknown email, wrong password and Google-only accounts
  // (no password set): don't leak which accounts exist or how they sign in.
  const valid = user?.passwordHash ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !valid) {
    return {
      message: t.auth.invalidCredentials,
      values: formValues(formData),
    };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
