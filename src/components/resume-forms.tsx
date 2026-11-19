"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { deleteResume, uploadResume } from "@/actions/resumes";
import { useI18n } from "@/i18n/client";

export function ResumeUploadForm({ limitMessage }: { limitMessage: string | null }) {
  const [state, action, pending] = useActionState(uploadResume, undefined);
  const { t } = useI18n();
  const copy = t.resumes;
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  if (limitMessage) {
    return <p className="rounded-lg bg-status-interview-soft px-3 py-2 text-sm text-status-interview-ink">{limitMessage}</p>;
  }

  const fileError = state?.errors?.file?.[0];
  return (
    <form ref={form} action={action} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="resume-name" className="label">{copy.nameLabel}</label>
        <input id="resume-name" name="name" maxLength={60} className="input" placeholder={copy.namePlaceholder} aria-describedby="resume-name-help" />
        <p id="resume-name-help" className="mt-1 text-xs text-ink-muted">{copy.nameHelp}</p>
      </div>
      <div>
        <label htmlFor="resume-file" className="label">{copy.fileLabel}</label>
        <input
          id="resume-file"
          name="file"
          type="file"
          accept="application/pdf,.pdf"
          required
          className="input file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-3 file:py-1 file:text-sm file:font-medium file:text-ink-strong"
          aria-describedby="resume-file-help"
          aria-invalid={Boolean(fileError)}
        />
        {fileError ? (
          <p className="field-error">{fileError}</p>
        ) : (
          <p id="resume-file-help" className="mt-1 text-xs text-ink-muted">{copy.fileHelp}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="btn-primary">{pending ? copy.uploading : copy.uploadButton}</button>
        {state?.message && (
          <p role="status" className={`text-sm ${state.ok ? "text-success" : "text-error"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}

export function DeleteResumeButton({ id, confirmText }: { id: string; confirmText: string }) {
  const { t } = useI18n();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm(confirmText)) startTransition(() => deleteResume(id));
      }}
      className="btn-ghost px-3 py-1.5 text-sm text-error"
    >
      {pending ? t.resumes.deleting : t.resumes.delete}
    </button>
  );
}
