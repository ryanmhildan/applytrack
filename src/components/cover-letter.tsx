"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { fetchJobDescription, generateCoverLetter, saveCoverLetter, type CoverLetterState } from "@/actions/cover-letter";
import { JOB_DESCRIPTION_MAX, LETTER_MAX, letterFileName, type LetterLanguage } from "@/lib/cover-letter";
import { useI18n } from "@/i18n/client";
import { ResumeUploadForm } from "./resume-forms";

/** Monthly letters on plans that have a limit: how many are left, and when the month starts over (ISO date). */
export type LetterQuota = { left: number; limit: number; resetsOn: string };

export type SavedCoverLetter = { body: string; language: LetterLanguage; jobDescription: string | null; generatedAt: string };

type Props = {
  applicationId: string;
  company: string;
  /** Null on plans without a monthly limit. */
  quota: LetterQuota | null;
  aiEnabled: boolean;
  resumes: { id: string; name: string }[];
  /** The CV already attached to the application, picked by default. */
  resumeId: string | null;
  /** Why no CV can be added (the plan's list is full), or null when one can. */
  uploadLimit: string | null;
  /** The job ad kept on the application (imported or fetched earlier). */
  jobDescription: string | null;
  /** Where the job ad can be read from: the posting link's job board, or null without a link. */
  postingSource: string | null;
  initial: SavedCoverLetter | null;
};

/** Application page → Cover letter: pick or upload a CV, let Gemini write the letter, then edit, copy or download it. */
export function CoverLetterCard(props: Props) {
  const { t, locale, intl } = useI18n();
  const copy = t.coverLetter;

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="cover-letter-title">
      <h2 id="cover-letter-title" className="section-title">{copy.title}</h2>
      <p className="mt-1 mb-4 text-sm text-ink-muted">{copy.subtitle}</p>
      {!props.aiEnabled && !props.initial ? (
        <p className="rounded-xl border border-line bg-surface-muted p-4 text-sm text-ink-secondary">{copy.unconfigured}</p>
      ) : (
        <Writer {...props} defaultLanguage={props.initial?.language ?? (locale === "id" ? "id" : "en")} intl={intl} />
      )}
    </section>
  );
}

const GENERATE_FORM = "cover-letter-generate";

function Writer({
  applicationId,
  company,
  aiEnabled,
  resumes,
  resumeId,
  uploadLimit,
  jobDescription,
  postingSource,
  initial,
  defaultLanguage,
  intl,
  quota,
}: Props & { defaultLanguage: LetterLanguage; intl: string }) {
  const { t } = useI18n();
  const copy = t.coverLetter;
  const [genState, generate, generating] = useActionState(generateCoverLetter.bind(null, applicationId), undefined);
  // The newest letter: the one just written, else the saved one. The form below starts from its choices.
  const letter = genState?.letter ?? initial;
  const language = letter?.language ?? defaultLanguage;
  const hasLetter = Boolean(letter);
  // A refusal for an empty month says so at once; otherwise the page's count is current.
  const left = quota ? Math.min(quota.left, genState?.quotaLeft ?? quota.left) : null;
  const usedUp = left === 0;
  const resetsOn = quota && new Intl.DateTimeFormat(intl, { dateStyle: "long", timeZone: "UTC" }).format(new Date(quota.resetsOn));

  // The CV to write from. A CV uploaded here is picked as soon as it is saved.
  const [picked, setPicked] = useState(resumeId);
  const chosen = resumes.some((r) => r.id === picked) ? picked! : resumes[0]?.id;
  const [uploading, setUploading] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const noResumes = resumes.length === 0;

  // The job ad box can be filled from the posting link instead of by pasting.
  const jobBox = useRef<HTMLTextAreaElement>(null);
  const [fetching, startFetch] = useTransition();
  const [fetched, setFetched] = useState<{ ok: boolean; text: string } | null>(null);
  function fetchAd() {
    if (jobBox.current?.value.trim() && !confirm(copy.fetch.replace)) return;
    setFetched(null);
    startFetch(async () => {
      const result = await fetchJobDescription(applicationId);
      if (result.ok && jobBox.current) jobBox.current.value = result.description;
      setFetched(result.ok ? { ok: true, text: copy.fetch.done(postingSource ?? "") } : { ok: false, text: result.error });
    });
  }

  const uploadPanel = !uploadLimit && (
    <div id="cover-letter-upload" className="rounded-xl border border-line bg-surface-muted p-4">
      <ResumeUploadForm
        limitMessage={null}
        idPrefix="cover-letter-cv"
        onUploaded={(created) => {
          setPicked(created.id);
          setUploading(false);
          setAdded(created.name);
        }}
      />
    </div>
  );

  return (
    <div className="space-y-5">
      {aiEnabled && noResumes && (
        <div className="space-y-3">
          <p className="text-sm text-ink-secondary">{copy.noResumes}</p>
          {uploadLimit ? <FullNotice message={uploadLimit} /> : uploadPanel}
        </div>
      )}

      {aiEnabled && !noResumes && (
        <div className="space-y-4">
          {/* On a phone the upload panel sits right under the CV picker it adds to; from sm up, CV and language share a row and the panel spans below. */}
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <div className="sm:col-start-1 sm:row-start-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <label htmlFor="cl-resume" className="label">{copy.resumeLabel}</label>
                {!uploadLimit && (
                  <button
                    type="button"
                    onClick={() => {
                      setUploading((open) => !open);
                      setAdded(null);
                    }}
                    aria-expanded={uploading}
                    aria-controls="cover-letter-upload"
                    className="text-xs font-medium text-accent-ink underline-offset-4 hover:underline"
                  >
                    {uploading ? copy.cancelUpload : `+ ${copy.addResume}`}
                  </button>
                )}
              </div>
              <select
                id="cl-resume"
                name="resumeId"
                form={GENERATE_FORM}
                className="input"
                value={chosen}
                onChange={(e) => {
                  setPicked(e.target.value);
                  setAdded(null);
                }}
                aria-describedby="cl-resume-hint"
                required
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <p id="cl-resume-hint" className="mt-1 text-xs text-ink-muted">
                {added ? <span role="status" className="text-success">{copy.resumeAdded(added)}</span> : copy.resumeHint}
              </p>
            </div>
            {uploading && <div className="sm:col-span-2 sm:row-start-2">{uploadPanel}</div>}
            {uploadLimit && (
              <div className="sm:col-span-2 sm:row-start-2">
                <FullNotice message={uploadLimit} />
              </div>
            )}
            <div className="sm:col-start-2 sm:row-start-1">
              <label htmlFor="cl-language" className="label">{copy.languageLabel}</label>
              {/* Remounted with each new letter, like the form below, to show that letter's choice. */}
              <select key={letter?.generatedAt ?? "new"} id="cl-language" name="language" form={GENERATE_FORM} className="input" defaultValue={language}>
                <option value="id">{copy.languages.id}</option>
                <option value="en">{copy.languages.en}</option>
              </select>
            </div>
          </div>

          <form
            id={GENERATE_FORM}
            // React empties a form after its action; remounting it on each new letter keeps that letter's choices instead.
            key={letter?.generatedAt ?? "new"}
            action={generate}
            onSubmit={(e) => {
              if (hasLetter && !confirm(copy.confirmRegenerate)) e.preventDefault();
            }}
            className="space-y-4"
          >
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <label htmlFor="cl-job" className="label">{copy.jobDescriptionLabel}</label>
                {postingSource && (
                  <button
                    type="button"
                    onClick={fetchAd}
                    disabled={fetching}
                    className="text-xs font-medium text-accent-ink underline-offset-4 hover:underline disabled:text-ink-muted disabled:no-underline"
                  >
                    {fetching ? copy.fetch.fetching : copy.fetch.button}
                  </button>
                )}
              </div>
              <textarea
                ref={jobBox}
                id="cl-job"
                name="jobDescription"
                rows={6}
                maxLength={JOB_DESCRIPTION_MAX}
                className="input"
                defaultValue={letter?.jobDescription ?? jobDescription ?? ""}
                aria-describedby="cl-job-hint"
              />
              <p id="cl-job-hint" className="mt-1 text-xs" aria-live="polite">
                {fetched ? (
                  <span className={fetched.ok ? "text-success" : "text-danger"}>{fetched.text}</span>
                ) : (
                  <span className="text-ink-muted">{copy.jobDescriptionHint}</span>
                )}
              </p>
            </div>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink-secondary">
              <input type="checkbox" name="consent" value="true" required className="mt-0.5 size-4 shrink-0 rounded border-line-strong accent-accent" />
              <span>{copy.consent}</span>
            </label>
            {quota && usedUp ? (
              <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface-muted p-4 sm:flex-row sm:items-center sm:justify-between">
                <p role="status" className="text-sm text-ink-secondary">
                  {copy.quotaUsed(quota.limit)} {resetsOn && copy.quotaResets(resetsOn)}
                </p>
                <Link href="/plans" className="btn-primary shrink-0 px-4 py-1.5 text-sm">{copy.upgrade}</Link>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button disabled={generating} className={hasLetter ? "btn-ghost" : "btn-primary"}>
                  {generating ? copy.generating : hasLetter ? copy.regenerate : copy.generate}
                </button>
                {quota && left !== null && (
                  <p className="text-xs text-ink-muted">
                    {copy.quotaLeft(left, quota.limit)}{" "}
                    <Link href="/plans" className="font-medium text-accent-ink underline-offset-4 hover:underline">{copy.upgrade}</Link>
                  </p>
                )}
                {genState?.error && !generating && <p role="alert" className="w-full text-sm text-danger">{genState.error}</p>}
              </div>
            )}
          </form>
        </div>
      )}

      {letter && (
        <LetterEditor
          // A newly written letter replaces whatever was in the editor.
          key={letter.generatedAt}
          applicationId={applicationId}
          body={letter.body}
          generatedAt={letter.generatedAt}
          fileName={letterFileName(company, language)}
          intl={intl}
          separated={aiEnabled}
        />
      )}
    </div>
  );
}

/** The plan's CV list is full: say so, and where to make room. */
function FullNotice({ message }: { message: string }) {
  const { t } = useI18n();
  return (
    <p className="text-xs text-ink-muted">
      {message}{" "}
      <Link href="/resumes" className="font-medium text-accent-ink underline-offset-4 hover:underline">{t.coverLetter.manageResumes}</Link>
    </p>
  );
}

function LetterEditor({
  applicationId,
  body,
  generatedAt,
  fileName,
  intl,
  separated,
}: {
  applicationId: string;
  body: string;
  generatedAt: string;
  fileName: string;
  intl: string;
  separated: boolean;
}) {
  const { t } = useI18n();
  const copy = t.coverLetter;
  const [text, setText] = useState(body);
  const [savedText, setSavedText] = useState(body);
  const [copied, setCopied] = useState(false);
  const [state, save, saving] = useActionState(async (prev: CoverLetterState, formData: FormData) => {
    const result = await saveCoverLetter(applicationId, prev, formData);
    if (result?.ok) setSavedText(String(formData.get("body") ?? ""));
    return result;
  }, undefined);
  const dirty = text.trim() !== savedText.trim();

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  function download() {
    const url = URL.createObjectURL(new Blob([text.replace(/\n/g, "\r\n")], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  const date = new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeStyle: "short" }).format(new Date(generatedAt));

  return (
    <form action={save} className={`space-y-3 ${separated ? "border-t border-line pt-5" : ""}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="cl-body" className="label mb-0">{copy.letterLabel}</label>
        {dirty && <span className="text-xs text-ink-muted">{copy.unsaved}</span>}
      </div>
      <textarea
        id="cl-body"
        name="body"
        rows={16}
        maxLength={LETTER_MAX}
        className="input leading-relaxed"
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-describedby="cl-body-note"
      />
      <p id="cl-body-note" className="text-xs text-ink-muted">{copy.written(date)}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={saving || !dirty} className="btn-primary">{saving ? copy.saving : copy.save}</button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
        >
          {copied ? copy.copied : copy.copy}
        </button>
        <button type="button" className="btn-ghost" onClick={download}>{copy.download}</button>
        {state?.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
        {state?.ok && !dirty && <p role="status" className="text-sm text-success">{state.message}</p>}
      </div>
    </form>
  );
}
