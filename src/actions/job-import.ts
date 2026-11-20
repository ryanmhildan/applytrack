"use server";

import { requireUser } from "@/lib/dal";
import { JobFetchError, fetchJobPage, type FetchFailure } from "@/lib/job-fetch";
import { foundAnything, parseJobPage, sourceFor, type ImportedJob } from "@/lib/job-import";
import { isFetchableUrl } from "@/lib/net";
import { takeImportSlot } from "@/lib/login-throttle";

export type ImportResult =
  | { ok: true; job: ImportedJob; complete: boolean }
  // Even on failure the link and source can still prefill the form.
  | { ok: false; reason: FetchFailure | "noDetails" | "tooMany"; job?: ImportedJob };

/** Reads company, role, location and salary from a job posting link, to prefill a new application. */
export async function importJobFromUrl(rawUrl: string): Promise<ImportResult> {
  const user = await requireUser();
  const raw = String(rawUrl ?? "").trim();
  const url = isFetchableUrl(raw);
  // A well-formed http(s) link that still fails points at a local or private address.
  if (!url) return { ok: false, reason: /^https?:\/\/[^\s/]+/i.test(raw) ? "blocked" : "invalidUrl" };
  const fallback: ImportedJob = { jobUrl: url.href, source: sourceFor(url.href) };
  if (!(await takeImportSlot(user.id))) return { ok: false, reason: "tooMany", job: fallback };

  try {
    const page = await fetchJobPage(url.href);
    const job = parseJobPage(page.html, page.url);
    if (!foundAnything(job)) return { ok: false, reason: "noDetails", job };
    return { ok: true, job, complete: Boolean(job.role && job.company) };
  } catch (error) {
    const reason = error instanceof JobFetchError ? error.reason : "unreachable";
    // A blocked address must not leak through the prefilled link either.
    return { ok: false, reason, job: reason === "blocked" ? undefined : fallback };
  }
}
