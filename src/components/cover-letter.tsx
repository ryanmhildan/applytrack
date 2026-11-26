"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { generateCoverLetter, saveCoverLetter, type CoverLetterState } from "@/actions/cover-letter";
import { JOB_DESCRIPTION_MAX, LETTER_MAX, letterFileName, type LetterLanguage } from "@/lib/cover-letter";
import { useI18n } from "@/i18n/client";

export type SavedCoverLetter = { body: string; language: LetterLanguage; jobDescription: string | null; generatedAt: string };

type Props = {
  applicationId: string;
  company: string;
  locked: boolean;
  aiEnabled: boolean;
  resumes: { id: string; name: string }[];
  /** The CV already attached to the application, picked by default. */
  resumeId: string | null;
  initial: SavedCoverLetter | null;
};

/** Application page → Cover letter: pick a CV, let Gemini write the letter, then edit, copy or download it. */
export function CoverLetterCard({ applicationId, company, locked, aiEnabled, resumes, resumeId, initial }: Props) {
  const { t, locale, intl } = useI18n();
  const copy = t.coverLetter;

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="cover-letter-title">
      <h2 id="cover-letter-title" className="section-title">{copy.title}</h2>
      <p className="mt-1 mb-4 text-sm text-ink-muted">{copy.subtitle}</p>
      {locked ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface-muted p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-secondary">{copy.locked}</p>
          <Link href="/plans" className="btn-primary shrink-0 px-4 py-1.5 text-sm">{copy.upgrade}</Link>
        </div>
      ) : !aiEnabled && !initial ? (
        <p className="rounded-xl border border-line bg-surface-muted p-4 text-sm text-ink-secondary">{copy.unconfigured}</p>
      ) : resumes.length === 0 && !initial ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-line bg-surface-muted p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-secondary">{copy.noResumes}</p>
          <Link href="/resumes" className="btn-ghost shrink-0 px-4 py-1.5 text-sm">{copy.toResumes}</Link>
        </div>
      ) : (
        <Writer
          applicationId={applicationId}
          company={company}
          aiEnabled={aiEnabled}
          resumes={resumes}
          resumeId={resumeId}
          initial={initial}
          defaultLanguage={initial?.language ?? (locale === "id" ? "id" : "en")}
          intl={intl}
        />
      )}
    </section>
  );
}

function Writer({
  applicationId,
  company,
  aiEnabled,
  resumes,
  resumeId,
  initial,
  defaultLanguage,
  intl,
}: Omit<Props, "locked"> & { defaultLanguage: LetterLanguage; intl: string }) {
  const { t } = useI18n();
  const copy = t.coverLetter;
  const [genState, generate, generating] = useActionState(generateCoverLetter.bind(null, applicationId), undefined);
  const [language, setLanguage] = useState<LetterLanguage>(defaultLanguage);

  // The newest letter: the one just written, else the saved one.
  const letter = genState?.letter ?? (initial && { body: initial.body, generatedAt: initial.generatedAt });
  const hasLetter = Boolean(letter);

  return (
    <div className="space-y-5">
      {aiEnabled && resumes.length > 0 && (
        <form
          action={generate}
          onSubmit={(e) => {
            if (hasLetter && !confirm(copy.confirmRegenerate)) e.preventDefault();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <div>
              <label htmlFor="cl-resume" className="label">{copy.resumeLabel}</label>
              <select id="cl-resume" name="resumeId" className="input" defaultValue={resumeId ?? resumes[0].id} aria-describedby="cl-resume-hint" required>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <p id="cl-resume-hint" className="mt-1 text-xs text-ink-muted">{copy.resumeHint}</p>
            </div>
            <div>
              <label htmlFor="cl-language" className="label">{copy.languageLabel}</label>
              <select id="cl-language" name="language" className="input" value={language} onChange={(e) => setLanguage(e.target.value as LetterLanguage)}>
                <option value="id">{copy.languages.id}</option>
                <option value="en">{copy.languages.en}</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="cl-job" className="label">{copy.jobDescriptionLabel}</label>
            <textarea
              id="cl-job"
              name="jobDescription"
              rows={4}
              maxLength={JOB_DESCRIPTION_MAX}
              className="input"
              defaultValue={initial?.jobDescription ?? ""}
              aria-describedby="cl-job-hint"
            />
            <p id="cl-job-hint" className="mt-1 text-xs text-ink-muted">{copy.jobDescriptionHint}</p>
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink-secondary">
            <input type="checkbox" name="consent" value="true" required className="mt-0.5 size-4 shrink-0 rounded border-line-strong accent-accent" />
            <span>{copy.consent}</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button disabled={generating} className={hasLetter ? "btn-ghost" : "btn-primary"}>
              {generating ? copy.generating : hasLetter ? copy.regenerate : copy.generate}
            </button>
            {genState?.error && !generating && <p role="alert" className="text-sm text-danger">{genState.error}</p>}
          </div>
        </form>
      )}

      {letter && (
        <LetterEditor
          // A newly written letter replaces whatever was in the editor.
          key={letter.generatedAt}
          applicationId={applicationId}
          body={letter.body}
          generatedAt={letter.generatedAt}
          fileName={letterFileName(company, genState?.letter ? language : (initial?.language ?? language))}
          intl={intl}
          separated={aiEnabled && resumes.length > 0}
        />
      )}
    </div>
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
