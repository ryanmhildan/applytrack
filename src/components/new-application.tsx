"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createApplication } from "@/actions/applications";
import { importJobFromUrl, type ImportResult } from "@/actions/job-import";
import { jobFromPastedText, type ImportedJob } from "@/lib/job-import";
import { JOBFINDER_READY } from "@/lib/features";
import type { PlanId } from "@/lib/plans";
import { useI18n } from "@/i18n/client";
import { ApplicationForm, type ApplicationDefaults, type ResumeOption } from "./application-form";
import { BookmarkletInstall } from "./bookmarklet-install";
import {
  JobFinderExplorer,
  type AnalyzedResumeItem,
  type ExistingBoardApp,
} from "./jobfinder-explorer";

const toDefaults = (job: ImportedJob, resumeId?: string | null): ApplicationDefaults => ({
  company: job.company,
  role: job.role,
  location: job.location,
  source: job.source,
  jobUrl: job.jobUrl || undefined,
  salaryMin: job.salaryMin,
  salaryMax: job.salaryMax,
  jobDescription: job.description,
  ...(resumeId ? { resumeId } : {}),
});

// Where the details came from: the server import, the bookmarklet, or a pasted page.
type Outcome = (ImportResult & { via?: "bookmarklet" | "paste" }) | { ok: false; reason: "pasteUnknown"; job?: undefined };

/**
 * "Import from a job link" box above the new-application form; a hit prefills the form.
 * Also integrates the JobFinder Explorer catalog below so users can discover openings,
 * fill the form in one click, or save straight to the Kanban board.
 */
export function NewApplication({
  initialUrl = "",
  prefilled,
  resumes,
  plan = "PLUS",
  analyzedResumes = [],
  existingApps = [],
}: {
  initialUrl?: string;
  prefilled?: ImportedJob;
  resumes: ResumeOption[];
  plan?: PlanId;
  analyzedResumes?: AnalyzedResumeItem[];
  existingApps?: ExistingBoardApp[];
}) {
  const { t } = useI18n();
  const copy = t.application.import;
  const [url, setUrl] = useState(initialUrl);
  const [defaults, setDefaults] = useState<ApplicationDefaults>(() => (prefilled ? toDefaults(prefilled) : {}));
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Outcome | null>(() =>
    prefilled ? { ok: true, job: prefilled, complete: Boolean(prefilled.role && prefilled.company), via: "bookmarklet" } : null,
  );
  const [pending, startTransition] = useTransition();
  const started = useRef(false);
  const formCardRef = useRef<HTMLDivElement>(null);

  function apply(job: ImportedJob | undefined, resumeId?: string | null) {
    if (!job) return;
    setDefaults(toDefaults(job, resumeId));
    // Remounts the form so the new defaults show up.
    setVersion((v) => v + 1);
  }

  function load(link: string) {
    startTransition(async () => {
      const outcome = await importJobFromUrl(link);
      setResult(outcome);
      apply(outcome.job);
    });
  }

  function run(value: string) {
    const link = value.trim();
    if (!link) return;
    setResult(null);
    load(link);
  }

  /** A whole job page pasted in (Ctrl+A, Ctrl+C): read it here, keeping any link already given. */
  function readPage(text: string) {
    const found = jobFromPastedText(text);
    if (!found) {
      setResult({ ok: false, reason: "pasteUnknown" });
      return;
    }
    const link = result?.job?.jobUrl || (/^https?:\/\//i.test(url.trim()) ? url.trim() : "");
    const job: ImportedJob = { ...found, jobUrl: link, source: found.source ?? result?.job?.source };
    setResult({ ok: true, job, complete: Boolean(job.role && job.company), via: "paste" });
    apply(job);
  }

  function selectFromCatalog(job: ImportedJob, resumeId?: string | null) {
    setUrl(job.jobUrl ?? "");
    setResult({ ok: true, job, complete: true });
    apply(job, resumeId);
    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // The bookmarklet's fields are already in the form: drop them from the address bar.
    if (prefilled) window.history.replaceState(null, "", window.location.pathname);
    // A bare /applications/new?url=… is imported on the server right away.
    else if (initialUrl.trim()) load(initialUrl.trim());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once for the initial link
  }, [initialUrl]);

  const source = result?.job?.source ?? "";
  const message = !result
    ? null
    : result.ok
      ? result.complete
        ? result.via === "bookmarklet"
          ? copy.fromBookmarklet(source)
          : result.via === "paste"
            ? copy.fromPaste(source)
            : copy.filled(source)
        : copy.partial
      : {
          invalidUrl: copy.invalidUrl,
          blocked: copy.blocked,
          unreachable: copy.unreachable,
          notHtml: copy.notHtml,
          denied: copy.denied(source),
          // JobStreet pages can be pasted in whole, so point there instead of manual entry.
          noDetails: source === "JobStreet" ? copy.denied(source) : copy.noDetails(source),
          pasteUnknown: copy.pasteUnknown,
          tooMany: copy.tooMany,
        }[result.reason];
  const tone = result?.ok ? "bg-accent-soft text-accent-ink" : result?.job ? "bg-status-interview-soft text-status-interview-ink" : "bg-danger-soft text-error";

  return (
    <div className="space-y-8">
      <div ref={formCardRef} className="card overflow-hidden">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(url);
          }}
          className="border-b border-line bg-surface-muted/60 p-4 sm:p-6"
        >
          <label htmlFor="import-url" className="label">
            {copy.label}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="import-url"
              type="text"
              inputMode="url"
              autoComplete="off"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData("text").trim();
                // A copied page has many lines; a one-line box would squash them.
                if (pasted.includes("\n")) {
                  e.preventDefault();
                  readPage(pasted);
                } else if (!url.trim() && /^https?:\/\//i.test(pasted)) {
                  // Pasting a link into an empty box is the whole intent: import straight away.
                  e.preventDefault();
                  setUrl(pasted);
                  run(pasted);
                }
              }}
              placeholder={copy.placeholder}
              className="input flex-1"
              aria-describedby="import-hint"
            />
            <button type="submit" disabled={pending || !url.trim()} className="btn-primary shrink-0 px-5">
              {pending ? copy.reading : copy.button}
            </button>
          </div>
          <p id="import-hint" className="mt-2 text-xs text-ink-muted">
            {copy.hint}
          </p>
          <BookmarkletInstall />
          <p aria-live="polite" className={message ? `mt-3 rounded-lg px-3 py-2 text-sm ${tone}` : "sr-only"}>
            {message}
          </p>
        </form>

        <div className="p-4 sm:p-6">
          <ApplicationForm action={createApplication} resumes={resumes} defaults={defaults} version={String(version)} submitLabel={t.application.saveNew} />
        </div>
      </div>

      {/* The sample catalog is a side route to the form: folded away until asked for. */}
      {JOBFINDER_READY && (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 transition hover:border-line-strong sm:px-6 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0">
              <span className="section-title block">{t.jobfinder.compactTitle}</span>
              <span className="mt-1 block text-xs text-ink-muted">{t.jobfinder.compactSubtitle}</span>
            </span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-ink-muted transition group-open:rotate-180" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <div className="mt-4">
            <JobFinderExplorer
              plan={plan}
              resumes={analyzedResumes}
              existingApps={existingApps}
              mode="embedded"
              onSelectForForm={selectFromCatalog}
            />
          </div>
        </details>
      )}
    </div>
  );
}
