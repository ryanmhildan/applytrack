"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { PLAN_INFO, canAddResume } from "@/lib/plans";
import { RESUME_MAX_BYTES, checkResumeFile, resumeDisplayName } from "@/lib/resumes";
import { profileFromPdf } from "@/lib/resume-profile";
import type { FormState } from "@/lib/validation";
import { getI18n } from "@/i18n/server";

function refresh() {
  revalidatePath("/resumes");
  revalidatePath("/applications", "layout");
}

export type UploadResumeState = (NonNullable<FormState> & { /** The CV just created, with its name. */ created?: { id: string; name: string } }) | undefined;

export async function uploadResume(_: UploadResumeState, formData: FormData): Promise<UploadResumeState> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const copy = t.resumes;

  const count = await db.resume.count({ where: { userId: user.id } });
  if (!canAddResume(user.plan, count)) {
    return { message: copy.limitReached(PLAN_INFO[user.plan].label, PLAN_INFO[user.plan].maxResumes ?? 0) };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return { errors: { file: [copy.errors.missing] } };
  // Check the size before reading the whole upload into memory.
  if (file.size === 0) return { errors: { file: [copy.errors.missing] } };
  if (file.size > RESUME_MAX_BYTES) return { errors: { file: [copy.errors.tooBig] } };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const error = checkResumeFile(bytes);
  if (error) return { errors: { file: [copy.errors[error]] } };

  const fileName = file.name.slice(0, 120) || "CV.pdf";
  const name = resumeDisplayName(formData.get("name"), fileName);
  // Read the PDF once now, so the CV and JobFinder pages never have to load the file again.
  const profile = await profileFromPdf(bytes);
  const created = await db.resume.create({
    data: { userId: user.id, name, fileName, size: bytes.length, profile, file: { create: { data: bytes } } },
    select: { id: true, name: true },
  });
  refresh();
  revalidatePath("/jobs");
  return { ok: true, message: copy.uploaded(name), created };
}

export async function deleteResume(id: string) {
  const user = await requireUser();
  // deleteMany scoped to the user: someone else's id deletes nothing.
  await db.resume.deleteMany({ where: { id, userId: user.id } });
  refresh();
}
