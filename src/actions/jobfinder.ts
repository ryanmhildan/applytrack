"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { STATUS_META } from "@/lib/domain";
import { PLAN_INFO, canAddApplication, canAddResume } from "@/lib/plans";
import { RESUME_MAX_BYTES, checkResumeFile, resumeDisplayName } from "@/lib/resumes";
import { CURATED_JOBS, redactContactDetails, type CVProfile } from "@/lib/jobfinder";
import { readPdfText } from "@/lib/pdf-text";
import { analyzeCvText } from "@/lib/jobfinder";
import { getI18n } from "@/i18n/server";

export type CvAnalysisResult =
  | { ok: true; resumeId: string; resumeName: string; profile: CVProfile }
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

/**
 * Calls Google Gemini API when GEMINI_API_KEY is configured, otherwise returns null
 * so the caller falls back cleanly to deterministic local PDF skill extraction.
 */
async function tryGeminiAnalysis(rawText: string, fallbackProfile: CVProfile): Promise<CVProfile | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) return null;

  const sanitized = redactContactDetails(rawText).slice(0, 25_000);
  if (sanitized.length < 40) return null;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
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
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        }),
        signal: AbortSignal.timeout(20_000),
      },
    );

    if (!response.ok) return null;
    const result = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const output = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();
    if (!output) return null;

    const parsed = JSON.parse(output) as Record<string, unknown>;
    const aiSkills = cleanStringArray(parsed.skills, 30);
    const mergedSkills = [...new Set([...aiSkills, ...fallbackProfile.skills])].slice(0, 25);

    return {
      summary: redactContactDetails(cleanString(parsed.summary, 500) || fallbackProfile.summary),
      skills: mergedSkills.length > 0 ? mergedSkills : fallbackProfile.skills,
      experienceSummary: redactContactDetails(
        cleanString(parsed.experienceSummary, 400) || fallbackProfile.experienceSummary,
      ),
      educationSummary: redactContactDetails(
        cleanString(parsed.educationSummary, 300) || fallbackProfile.educationSummary,
      ),
      preferredRoles:
        cleanStringArray(parsed.preferredRoles, 8).length > 0
          ? cleanStringArray(parsed.preferredRoles, 8)
          : fallbackProfile.preferredRoles,
      source: "gemini",
      readable: true,
    };
  } catch {
    // shortcut: fallback to local PDF skill engine when Gemini API is unreachable or quota-limited
    return null;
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

    if (canAddResume(user.plan, currentCount)) {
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
  const profile = (await tryGeminiAnalysis(text, localProfile)) ?? localProfile;

  // Keep the result, so JobFinder matches against it without reading the PDF again.
  if (targetResumeId !== "ephemeral") {
    await db.resume.updateMany({ where: { id: targetResumeId, userId: user.id }, data: { profile } });
    revalidatePath("/resumes");
    revalidatePath("/jobs");
    revalidatePath("/applications/new");
  }

  return { ok: true, resumeId: targetResumeId, resumeName: targetResumeName, profile };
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
