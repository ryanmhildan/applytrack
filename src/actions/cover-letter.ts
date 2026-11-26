"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { askGemini, type GeminiIssue } from "@/lib/gemini";
import { redactContactDetails } from "@/lib/jobfinder";
import { readPdfText } from "@/lib/pdf-text";
import { takeCoverLetterSlot } from "@/lib/login-throttle";
import { minutesLeft } from "@/lib/rate-limit";
import { JOB_DESCRIPTION_MAX, LETTER_MAX, buildCoverLetterPrompt, cleanLetter, isLetterLanguage } from "@/lib/cover-letter";
import { getI18n } from "@/i18n/server";

export type CoverLetterState =
  | {
      ok?: boolean;
      error?: string;
      /** The letter just written, with when, so the editor shows it straight away. */
      letter?: { body: string; generatedAt: string };
      message?: string;
    }
  | undefined;

/**
 * Writes the cover letter for one application with Gemini, from the CV the user
 * picked. The CV also becomes the one attached to the application.
 */
export async function generateCoverLetter(applicationId: string, _: CoverLetterState, formData: FormData): Promise<CoverLetterState> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const copy = t.coverLetter;
  if (user.plan === "FREE") return { error: copy.locked };
  if (formData.get("consent") !== "true") return { error: copy.consentRequired };

  const language = formData.get("language");
  if (!isLetterLanguage(language)) return { error: copy.languageRequired };
  const jobDescription = String(formData.get("jobDescription") ?? "").trim().slice(0, JOB_DESCRIPTION_MAX);

  const [app, resume] = await Promise.all([
    db.application.findFirst({ where: { id: applicationId, userId: user.id }, select: { id: true, company: true, role: true, location: true, resumeId: true } }),
    db.resume.findFirst({
      where: { id: String(formData.get("resumeId") ?? ""), userId: user.id },
      select: { id: true, file: { select: { data: true } } },
    }),
  ]);
  if (!app) return { error: copy.notFound };
  if (!resume?.file) return { error: copy.resumeRequired };

  const cvText = redactContactDetails(await readPdfText(new Uint8Array(resume.file.data)));
  if (cvText.length < 80) return { error: copy.unreadable };

  const wait = await takeCoverLetterSlot(user.id);
  if (wait > 0) return { error: copy.tooMany(minutesLeft(wait)) };

  const answer = await askGemini(
    buildCoverLetterPrompt({ cvText, applicantName: user.name, company: app.company, role: app.role, location: app.location, jobDescription, language }),
    { temperature: 0.4, timeoutMs: 45_000 },
  );
  if ("issue" in answer) return { error: copy.issues[answer.issue satisfies GeminiIssue] };
  const body = cleanLetter(answer.text);
  if (body.length < 200) {
    console.warn(`[gemini] cover letter too short (${body.length} characters)`);
    return { error: copy.issues.badOutput };
  }

  const generatedAt = new Date();
  await db.$transaction([
    db.coverLetter.upsert({
      where: { applicationId: app.id },
      create: { applicationId: app.id, language, jobDescription: jobDescription || null, body, generatedAt },
      update: { language, jobDescription: jobDescription || null, body, generatedAt },
    }),
    // The CV the letter was written from is the one sent with this application.
    ...(app.resumeId === resume.id ? [] : [db.application.update({ where: { id: app.id }, data: { resumeId: resume.id } })]),
  ]);
  revalidatePath(`/applications/${app.id}`);
  if (app.resumeId !== resume.id) revalidatePath("/resumes");
  return { ok: true, letter: { body, generatedAt: generatedAt.toISOString() } };
}

/** Saves the user's own edits to the letter. */
export async function saveCoverLetter(applicationId: string, _: CoverLetterState, formData: FormData): Promise<CoverLetterState> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const copy = t.coverLetter;
  const body = String(formData.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  if (!body) return { error: copy.emptyLetter };
  if (body.length > LETTER_MAX) return { error: copy.tooLong(LETTER_MAX) };

  // Only a letter of the user's own application: the filter on the relation does the ownership check.
  const { count } = await db.coverLetter.updateMany({ where: { applicationId, application: { userId: user.id } }, data: { body } });
  if (count === 0) return { error: copy.notFound };
  revalidatePath(`/applications/${applicationId}`);
  return { ok: true, message: copy.saved };
}
