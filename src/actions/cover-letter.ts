"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { askGemini, type GeminiIssue } from "@/lib/gemini";
import { redactContactDetails } from "@/lib/jobfinder";
import { readPdfText } from "@/lib/pdf-text";
import { takeCoverLetterSlot, takeImportSlot } from "@/lib/login-throttle";
import { minutesLeft } from "@/lib/rate-limit";
import { JOB_DESCRIPTION_MAX, LETTER_MAX, buildCoverLetterPrompt, cleanLetter, isLetterLanguage, type LetterLanguage } from "@/lib/cover-letter";
import { PLAN_INFO, quotaMonth, type PlanId } from "@/lib/plans";
import { JobFetchError, fetchJobPage } from "@/lib/job-fetch";
import { parseJobPage, sourceFor } from "@/lib/job-import";
import { isFetchableUrl } from "@/lib/net";
import { getI18n } from "@/i18n/server";

export type CoverLetterState =
  | {
      ok?: boolean;
      error?: string;
      /** The letter just written, with when, so the editor shows it straight away. */
      letter?: { body: string; generatedAt: string; language: LetterLanguage; jobDescription: string | null };
      message?: string;
      /** Set when the monthly letters ran out, so the card can say so without a reload. */
      quotaLeft?: number;
    }
  | undefined;

/**
 * Counts one letter toward the month on plans with a monthly limit. One conditional
 * update each, so two letters requested at once can't both take the last one.
 * Returns false when the month's letters are used up.
 */
async function takeMonthlyLetter(userId: string, plan: PlanId, month: string) {
  const limit = PLAN_INFO[plan].coverLettersPerMonth;
  if (limit === null) return true;
  // First letter of a new month: the old count no longer applies.
  const fresh = await db.user.updateMany({
    where: { id: userId, OR: [{ coverLetterMonth: null }, { coverLetterMonth: { not: month } }] },
    data: { coverLetterMonth: month, coverLettersUsed: 1 },
  });
  if (fresh.count === 1) return true;
  const more = await db.user.updateMany({
    where: { id: userId, coverLetterMonth: month, coverLettersUsed: { lt: limit } },
    data: { coverLettersUsed: { increment: 1 } },
  });
  return more.count === 1;
}

async function giveBackMonthlyLetter(userId: string, plan: PlanId, month: string) {
  if (PLAN_INFO[plan].coverLettersPerMonth === null) return;
  await db.user.updateMany({
    where: { id: userId, coverLetterMonth: month, coverLettersUsed: { gt: 0 } },
    data: { coverLettersUsed: { decrement: 1 } },
  });
}

/**
 * Writes the cover letter for one application with Gemini, from the CV the user
 * picked. The CV also becomes the one attached to the application.
 */
export async function generateCoverLetter(applicationId: string, _: CoverLetterState, formData: FormData): Promise<CoverLetterState> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const copy = t.coverLetter;
  if (formData.get("consent") !== "true") return { error: copy.consentRequired };

  const language = formData.get("language");
  if (!isLetterLanguage(language)) return { error: copy.languageRequired };
  const jobDescription = String(formData.get("jobDescription") ?? "").trim().slice(0, JOB_DESCRIPTION_MAX);

  const [app, resume] = await Promise.all([
    db.application.findFirst({ where: { id: applicationId, userId: user.id }, select: { id: true, company: true, role: true, location: true, resumeId: true, jobDescription: true } }),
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
  const month = quotaMonth();
  if (!(await takeMonthlyLetter(user.id, user.plan, month))) {
    return { error: copy.quotaUsed(PLAN_INFO[user.plan].coverLettersPerMonth ?? 0), quotaLeft: 0 };
  }

  const answer = await askGemini(
    buildCoverLetterPrompt({ cvText, applicantName: user.name, company: app.company, role: app.role, location: app.location, jobDescription, language }),
    { temperature: 0.4, timeoutMs: 45_000 },
  );
  const body = "issue" in answer ? "" : cleanLetter(answer.text);
  if ("issue" in answer || body.length < 200) {
    if (!("issue" in answer)) console.warn(`[gemini] cover letter too short (${body.length} characters)`);
    // Nothing was written, so it doesn't count toward the month.
    await giveBackMonthlyLetter(user.id, user.plan, month);
    return { error: copy.issues["issue" in answer ? (answer.issue satisfies GeminiIssue) : "badOutput"] };
  }

  const generatedAt = new Date();
  await db.$transaction([
    db.coverLetter.upsert({
      where: { applicationId: app.id },
      create: { applicationId: app.id, language, jobDescription: jobDescription || null, body, generatedAt },
      update: { language, jobDescription: jobDescription || null, body, generatedAt },
    }),
    // The CV the letter was written from is the one sent with this application,
    // and a job ad pasted here becomes the application's own.
    ...(app.resumeId === resume.id && (!jobDescription || jobDescription === app.jobDescription)
      ? []
      : [
          db.application.update({
            where: { id: app.id },
            data: { resumeId: resume.id, ...(jobDescription && { jobDescription }) },
          }),
        ]),
  ]);
  revalidatePath(`/applications/${app.id}`);
  if (app.resumeId !== resume.id) revalidatePath("/resumes");
  return { ok: true, letter: { body, generatedAt: generatedAt.toISOString(), language, jobDescription: jobDescription || null } };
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

export type FetchDescriptionResult = { ok: true; description: string } | { ok: false; error: string };

/**
 * Reads the job ad from the application's posting link, through the same guarded
 * fetch as the link import (no private addresses, counted toward its rate limit),
 * and keeps it on the application.
 */
export async function fetchJobDescription(applicationId: string): Promise<FetchDescriptionResult> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const copy = t.coverLetter.fetch;
  const app = await db.application.findFirst({ where: { id: applicationId, userId: user.id }, select: { id: true, jobUrl: true } });
  if (!app) return { ok: false, error: t.coverLetter.notFound };
  const url = app.jobUrl ? isFetchableUrl(app.jobUrl) : null;
  if (!url) return { ok: false, error: copy.noLink };
  const source = sourceFor(url.href) ?? url.hostname;
  if (!(await takeImportSlot(user.id))) return { ok: false, error: copy.tooMany };

  try {
    const page = await fetchJobPage(url.href);
    const description = parseJobPage(page.html, page.url).description;
    if (!description) return { ok: false, error: copy.none(source) };
    await db.application.update({ where: { id: app.id }, data: { jobDescription: description } });
    revalidatePath(`/applications/${app.id}`);
    return { ok: true, description };
  } catch (error) {
    const reason = error instanceof JobFetchError ? error.reason : "unreachable";
    return { ok: false, error: reason === "denied" ? copy.denied(source) : copy.unreachable };
  }
}
