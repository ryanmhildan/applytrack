"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { deleteSession } from "@/lib/session";
import { processAvatar } from "@/lib/avatar";
import { PLAN_INFO, PLAN_SWITCH_ENABLED, isPlan } from "@/lib/plans";
import {
  PasswordSchema,
  PreferencesSchema,
  ProfileSchema,
  fieldErrors,
  formValues,
  type FormState,
} from "@/lib/validation";

export async function updateProfile(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  await db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } });
  // The name appears in the header of every signed-in page.
  revalidatePath("/", "layout");
  return { ok: true, message: "Profil disimpan." };
}

export async function updatePreferences(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = PreferencesSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  await db.user.update({ where: { id: user.id }, data: { followUpDays: parsed.data.followUpDays } });
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  return { ok: true, message: "Pengaturan disimpan." };
}

/** Changes the password, or sets a first one for accounts created with Google. */
export async function changePassword(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = PasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { passwordHash } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (passwordHash) {
    const valid = await bcrypt.compare(parsed.data.currentPassword ?? "", passwordHash);
    if (!valid) return { errors: { currentPassword: ["Password saat ini salah."] } };
  }

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 10) },
  });
  revalidatePath("/settings");
  return { ok: true, message: passwordHash ? "Password diganti." : "Password dibuat. Sekarang kamu juga bisa masuk dengan email." };
}

/** Uploads a new profile photo, or removes it when submitted with intent=remove. */
export async function updateAvatar(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (formData.get("intent") === "remove") {
    await db.avatar.deleteMany({ where: { userId: user.id } });
    revalidatePath("/", "layout");
    return { ok: true, message: "Foto profil dihapus." };
  }

  const file = formData.get("photo");
  if (!(file instanceof File)) return { errors: { photo: ["Pilih foto terlebih dahulu."] } };

  const result = await processAvatar(file);
  if (!result.ok) return { errors: { photo: [result.error] } };

  await db.avatar.upsert({
    where: { userId: user.id },
    create: { userId: user.id, data: result.data },
    update: { data: result.data },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Foto profil diperbarui." };
}

/**
 * Switches plan. There is no payment provider yet, so this only works in
 * development (for testing limits and badges); production shows "coming soon".
 */
export async function changePlan(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!PLAN_SWITCH_ENABLED) return { message: "Pembayaran belum tersedia. Upgrade segera hadir." };

  const plan = formData.get("plan");
  if (!isPlan(plan)) return { message: "Paket tidak dikenal." };

  await db.user.update({ where: { id: user.id }, data: { plan } });
  revalidatePath("/", "layout");
  return { ok: true, message: `Paket diganti ke ${PLAN_INFO[plan].label}.` };
}

/** Permanently deletes the account and all its data (applications cascade). */
export async function deleteAccount(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const typed = String(formData.get("confirmEmail") ?? "").trim().toLowerCase();
  if (typed !== user.email) {
    return { errors: { confirmEmail: ["Ketik email akunmu persis untuk konfirmasi."] } };
  }

  await db.user.delete({ where: { id: user.id } });
  await deleteSession();
  redirect("/");
}
