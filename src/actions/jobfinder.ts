"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { STATUS_META } from "@/lib/domain";
import { PLAN_INFO, canAddApplication, canAddResume } from "@/lib/plans";
import { RESUME_MAX_BYTES, checkResumeFile, resumeDisplayName } from "@/lib/resumes";
import { CURATED_JOBS, analyzeCvText, redactContactDetails, type CVProfile } from "@/lib/jobfinder";
import { readPdfText } from "@/lib/pdf-text";
import { getI18n } from "@/i18n/server";

export type CvAnalysisResult =
  | { ok: true; resumeId: string; resumeName: string; profile: CVProfile; aiIssue?: GeminiIssue; /** An uploaded file was also added to the CV list. */ saved?: boolean }
  | { ok: false; error: string };

export type QuickSaveJobResult =
  | { ok: true; applicationId: string; status: "WISHLIST" | "APPLIED"; alreadyExists?: boolean }
  | { ok: false; error: string };

function cleanString(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function cleanStringArray(value: unknown, maxItems: number) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, maxItems);
}

/** Stable model used when GEMINI_MODEL is not set. Google's replacement for gemini-2.5-flash. */
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

/** Why a Gemini analysis did not happen, so the page can say so instead of quietly using the local result. */
export type GeminiIssue = "unconfigured" | "noText" | "rejected" | "model" | "quota" | "unavailable" | "badOutput";

type GeminiOutcome = { profile: CVProfile } | { issue: GeminiIssue };

function issueFromStatus(status: number): GeminiIssue {
  if (status === 400 || status === 401 || status === 403) return "rejected";
  if (status === 404) return "model";
  if (status === 429) return "quota";
  return "unavailable";
}

/**
 * Asks Google Gemini to analyze the CV text (contact details redacted first).
 * Every failure is logged with Google's reason (never the key) and returned as an
 * issue, so the caller keeps the local result and can tell the user why.
 */
async function tryGeminiAnalysis(rawText: string, fallbackProfile: CVProfile): Promise<GeminiOutcome> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return { issue: "unconfigured" };

  const model = (process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL).replace(/^models\//, "");
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) {
    console.warn("[gemini] GEMINI_MODEL is not a valid model id");
    return { issue: "model" };
  }

  const sanitized = redactContactDetails(rawText).slice(0, 25_000);
  if (sanitized.length < 40) return { issue: "noText" };

  let response: Response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: [
                  "Analyze this sanitized resume and return only a JSON object with keys:",
                  "summary (concise career summary), skills (array of explicit technical & domain skills),",
                  "experienceSummary (brief experience summary),",
                  "educationSummary (brief education summary),",
                  "preferredRoles (array of plausible role titles based only on the resume).",
                  "Do not include personal identifiers, email addresses, or phone numbers.",
                  "Resume text:",
                  sanitized,
                ].join("\n"),
              },
            ],
          },
        ],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    console.warn(`[gemini] request to ${model} failed: ${error instanceof Error ? error.name : "error"}`);
    return { issue: "unavailable" };
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { status?: string; message?: string } } | null;
    console.warn(`[gemini] ${model} answered ${response.status} ${body?.error?.status ?? ""}: ${(body?.error?.message ?? "").slice(0, 300)}`);
    return { issue: issueFromStatus(response.status) };
  }

  try {
    const result = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    const output = (result.candidates?.[0]?.content?.parts ?? [])
      .filter((part) => !part.thought)
      .map((part) => part.text || "")
      .join("")
      .trim()
      // Some models still wrap JSON in a markdown fence.
      .replace(/^```(?:json)?\s*|\s*```$/g, "");
    if (!output) throw new Error("empty answer");

    const parsed = JSON.parse(output) as Record<string, unknown>;
    const aiSkills = cleanStringArray(parsed.skills, 30);
    const mergedSkills = [...new Set([...aiSkills, ...fallbackProfile.skills])].slice(0, 25);
    const roles = cleanStringArray(parsed.preferredRoles, 8);

    return {
      profile: {
        summary: redactContactDetails(cleanString(parsed.summary, 500) || fallbackProfile.summary),
        skills: mergedSkills.length > 0 ? mergedSkills : fallbackProfile.skills,
        experienceSummary: redactContactDetails(cleanString(parsed.experienceSummary, 400) || fallbackProfile.experienceSummary),
        educationSummary: redactContactDetails(cleanString(parsed.educationSummary, 300) || fallbackProfile.educationSummary),
        preferredRoles: roles.length > 0 ? roles : fallbackProfile.preferredRoles,
        source: "gemini",
        readable: true,
      },
    };
  } catch (error) {
    console.warn(`[gemini] ${model} gave an answer that is not the expected JSON: ${error instanceof Error ? error.message.slice(0, 120) : "error"}`);
    return { issue: "badOutput" };
  }
}

/**
 * Analyzes an existing stored CV or a newly uploaded PDF CV (with explicit privacy consent
 * and automatic PII redaction).
 */
export async function analyzeResumeAction(formData: FormData): Promise<CvAnalysisResult> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  if (user.plan === "FREE") {
    return { ok: false, error: t.resumes.aiAnalyzer.locked };
  }

  if (formData.get("consent") !== "true") {
    return { ok: false, error: t.resumes.aiAnalyzer.consentRequired };
  }

  const uploadedFile = formData.get("file");
  let targetResumeId = typeof formData.get("resumeId") === "string" ? String(formData.get("resumeId")).trim() : "";
  let targetResumeName = "";
  let pdfBytes: Uint8Array | null = null;
  let saved = false;

  if (uploadedFile instanceof File && uploadedFile.size > 0) {
    if (uploadedFile.size > RESUME_MAX_BYTES) {
      return { ok: false, error: t.resumes.errors.tooBig };
    }
    const bytes = new Uint8Array(await uploadedFile.arrayBuffer());
    const fileErr = checkResumeFile(bytes);
    if (fileErr) {
      return { ok: false, error: t.resumes.errors[fileErr] };
    }

    const currentCount = await db.resume.count({ where: { userId: user.id } });
    const fileName = uploadedFile.name.slice(0, 120) || "CV.pdf";
    targetResumeName = resumeDisplayName(formData.get("name"), fileName);

    // Kept in the CV list only when the user ticked it and the plan has room; otherwise analyzed only.
    if (formData.get("save") === "true" && canAddResume(user.plan, currentCount)) {
      const created = await db.resume.create({
        data: {
          userId: user.id,
          name: targetResumeName,
          fileName,
          size: bytes.length,
          file: { create: { data: bytes } },
        },
        select: { id: true, name: true },
      });
      targetResumeId = created.id;
      targetResumeName = created.name;
      saved = true;
      revalidatePath("/resumes");
      revalidatePath("/jobs");
      revalidatePath("/applications/new");
    } else {
      targetResumeId = "ephemeral";
    }
    pdfBytes = bytes;
  } else if (targetResumeId) {
    const stored = await db.resume.findFirst({
      where: { id: targetResumeId, userId: user.id },
      select: { id: true, name: true, file: { select: { data: true } } },
    });
    if (!stored || !stored.file) {
      return { ok: false, error: t.resumes.errors.missing };
    }
    targetResumeId = stored.id;
    targetResumeName = stored.name;
    pdfBytes = new Uint8Array(stored.file.data);
  } else {
    return { ok: false, error: t.resumes.errors.missing };
  }

  const text = await readPdfText(pdfBytes);
  const localProfile = analyzeCvText(text);
  const outcome = await tryGeminiAnalysis(text, localProfile);
  const profile = "profile" in outcome ? outcome.profile : localProfile;
  const aiIssue = "issue" in outcome ? outcome.issue : undefined;

  // Keep the result, so JobFinder matches against it without reading the PDF again.
  if (targetResumeId !== "ephemeral") {
    await db.resume.updateMany({ where: { id: targetResumeId, userId: user.id }, data: { profile } });
    revalidatePath("/resumes");
    revalidatePath("/jobs");
    revalidatePath("/applications/new");
  }

  return { ok: true, resumeId: targetResumeId, resumeName: targetResumeName, profile, aiIssue, saved };
}

/**
 * Quickly saves a JobFinder catalog job directly to the user's Kanban board
 * as WISHLIST or APPLIED, preventing duplicates if the same company + role already exists.
 */
export async function quickSaveCatalogJob(
  jobId: string,
  status: "WISHLIST" | "APPLIED",
  resumeId?: string | null,
): Promise<QuickSaveJobResult> {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  if (user.plan === "FREE") {
    return { ok: false, error: t.jobfinder.locked.body };
  }

  const job = CURATED_JOBS.find((j) => j.id === jobId);
  if (!job) {
    return { ok: false, error: "Job not found" };
  }

  // Check if user already saved this company + role
  const existing = await db.application.findFirst({
    where: {
      userId: user.id,
      company: { equals: job.company, mode: "insensitive" },
      role: { equals: job.title, mode: "insensitive" },
    },
    select: { id: true, status: true },
  });

  if (existing) {
    return {
      ok: true,
      applicationId: existing.id,
      status: existing.status === "WISHLIST" ? "WISHLIST" : "APPLIED",
      alreadyExists: true,
    };
  }

  const count = await db.application.count({ where: { userId: user.id } });
  if (!canAddApplication(user.plan, count)) {
    return {
      ok: false,
      error: t.application.limitReached(PLAN_INFO[user.plan].label, PLAN_INFO[user.plan].maxApplications ?? 0),
    };
  }

  const validResume = resumeId
    ? await db.resume.findFirst({ where: { id: resumeId, userId: user.id }, select: { id: true } })
    : null;

  const last = await db.application.findFirst({
    where: { userId: user.id, status },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  const created = await db.application.create({
    data: {
      userId: user.id,
      company: job.company,
      role: job.title,
      location: job.location,
      source: job.sourcePlatform,
      jobUrl: null,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      status,
      appliedAt: status === "APPLIED" ? new Date() : null,
      resumeId: validResume?.id ?? null,
      position: (last?.position ?? -1) + 1,
      activities: {
        create: { type: "CREATED", message: STATUS_META[status].label },
      },
    },
    select: { id: true },
  });

  revalidatePath("/dashboard");
  revalidatePath("/board");
  revalidatePath("/jobs");
  revalidatePath("/applications/new");

  return { ok: true, applicationId: created.id, status };
}
