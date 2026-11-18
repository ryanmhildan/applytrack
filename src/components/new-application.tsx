"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createApplication } from "@/actions/applications";
import { importJobFromUrl, type ImportResult } from "@/actions/job-import";
import type { ImportedJob } from "@/lib/job-import";
import { useI18n } from "@/i18n/client";
import { ApplicationForm, type ApplicationDefaults } from "./application-form";
import { BookmarkletInstall } from "./bookmarklet-install";

const toDefaults = (job: ImportedJob): ApplicationDefaults => ({
  company: job.company,
  role: job.role,
  location: job.location,
  source: job.source,
  jobUrl: job.jobUrl,
  salaryMin: job.salaryMin,
  salaryMax: job.salaryMax,
});

/**
 * "Import from a job link" box above the new-application form; a hit prefills the form.
 * `prefilled` comes from the bookmarklet, which read the page in the user's own browser.
 */
export function NewApplication({ initialUrl = "", prefilled }: { initialUrl?: string; prefilled?: ImportedJob }) {
  const { t } = useI18n();
  const copy = t.application.import;
  const [url, setUrl] = useState(initialUrl);
  const [defaults, setDefaults] = useState<ApplicationDefaults>(() => (prefilled ? toDefaults(prefilled) : {}));
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<ImportResult | null>(() =>
    prefilled ? { ok: true, job: prefilled, complete: Boolean(prefilled.role && prefilled.company) } : null,
  );
  const [pending, startTransition] = useTransition();
  const started = useRef(false);

  function apply(job: ImportedJob | undefined) {
    if (!job) return;
    setDefaults(toDefaults(job));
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
        ? prefilled && result.job === prefilled
          ? copy.fromBookmarklet(source)
          : copy.filled(source)
        : copy.partial
      : {
          invalidUrl: copy.invalidUrl,
          blocked: copy.blocked,
          unreachable: copy.unreachable,
          notHtml: copy.notHtml,
          denied: copy.denied(source),
          noDetails: copy.noDetails(source),
        }[result.reason];
  const tone = result?.ok ? "bg-accent-soft text-accent-ink" : result?.job ? "bg-status-interview-soft text-status-interview-ink" : "bg-danger-soft text-error";

  return (
    <div className="card overflow-hidden">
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
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onPaste={(e) => {
              // Pasting into an empty box is the whole intent: import straight away.
              const pasted = e.clipboardData.getData("text").trim();
              if (!url.trim() && /^https?:\/\//i.test(pasted)) {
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
        <ApplicationForm action={createApplication} defaults={defaults} version={String(version)} submitLabel={t.application.saveNew} />
      </div>
    </div>
  );
}
