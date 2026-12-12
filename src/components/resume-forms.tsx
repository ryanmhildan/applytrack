"use client";

import {
  useActionState,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
  type DragEvent,
} from "react";
import Link from "next/link";
import { analyzeResumeAction, type GeminiIssue } from "@/actions/jobfinder";
import { deleteResume, uploadResume } from "@/actions/resumes";
import { JOBFINDER_READY } from "@/lib/features";
import type { CVProfile } from "@/lib/jobfinder";
import type { PlanId } from "@/lib/plans";
import { RESUME_MAX_BYTES, checkResumeFile } from "@/lib/resumes";
import { useI18n } from "@/i18n/client";

const SLOW_AFTER_MS = 5000;

const formatFileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/**
 * Ported from portal-riset's `FileDrop` (`frontend/src/js/forms/file-drop.tsx`)
 * and styled with Atra's design tokens (DESIGN.md).
 * Features:
 * - Drag & drop zone with depth counter + spring-like icon lift on hover
 * - Client-side pre-flight inspection (empty file, 2 MB size cap, and first-1KB `%PDF-` magic bytes)
 * - Selected file card with PDF icon, filename, tabular-nums size, "Ready to upload" status, and Clear button
 * - Indeterminate sweep progress bar + automatic slow-connection notice after 5 seconds
 * - Syncs validated File into a native `<input type="file" name={name}>` via DataTransfer so Server Actions work seamlessly
 */
export function PdfFileDrop({
  id: inputId,
  name = "file",
  label,
  selected,
  onSelect,
  busy = false,
  disabled = false,
  serverError = null,
  required = false,
}: {
  id?: string;
  name?: string;
  label: string;
  selected: File | null;
  onSelect: (file: File | null) => void;
  busy?: boolean;
  disabled?: boolean;
  serverError?: string | null;
  required?: boolean;
}) {
  const { t } = useI18n();
  const copy = t.resumes.fileDrop;
  const generatedId = useId();
  const id = inputId ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const depth = useRef(0);

  const [over, setOver] = useState(false);
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);

  // Sync the selected File into the hidden <input type="file"> so FormData(form) includes it
  useEffect(() => {
    const el = inputRef.current;
    if (!el || typeof DataTransfer === "undefined") return;
    const dt = new DataTransfer();
    if (selected) dt.items.add(selected);
    el.files = dt.files;
  }, [selected]);

  // Show slow-connection notice if upload takes longer than 5 seconds
  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);

  const locked = disabled || busy || checking;

  async function inspectAndTake(file: File | undefined) {
    if (!file || locked) return;
    setChecking(true);
    setProblem(null);

    if (file.size === 0) {
      setChecking(false);
      setProblem(copy.errEmpty);
      onSelect(null);
      return;
    }
    if (file.size > RESUME_MAX_BYTES) {
      setChecking(false);
      setProblem(copy.errTooLarge((file.size / 1024 / 1024).toFixed(1)));
      onSelect(null);
      return;
    }

    try {
      const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
      const check = checkResumeFile(head);
      setChecking(false);
      if (check === "notPdf") {
        setProblem(copy.errNotPdf);
        onSelect(null);
        return;
      }
      onSelect(file);
    } catch {
      setChecking(false);
      setProblem(copy.errNotPdf);
      onSelect(null);
    }
  }

  function handleDrag(event: DragEvent, step: 1 | -1 | 0) {
    event.preventDefault();
    if (locked) return;
    depth.current = Math.max(0, depth.current + step);
    setOver(depth.current > 0);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    depth.current = 0;
    setOver(false);
    void inspectAndTake(event.dataTransfer.files?.[0]);
  }

  function handleClear() {
    setProblem(null);
    onSelect(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const shownError = problem ?? serverError ?? null;

  return (
    <div className="flex flex-col gap-1.5">
      <div
        onDragEnter={(e) => handleDrag(e, 1)}
        onDragOver={(e) => handleDrag(e, 0)}
        onDragLeave={(e) => handleDrag(e, -1)}
        onDrop={handleDrop}
        className={`relative overflow-hidden rounded-xl border-[1.5px] transition duration-200 ${
          over
            ? "border-solid border-accent bg-accent-soft/60"
            : shownError
              ? "border-dashed border-danger-line bg-danger-soft/30"
              : selected
                ? "border-solid border-line-strong bg-surface"
                : "border-dashed border-line-strong bg-surface-muted/40 hover:border-line-hover"
        } ${disabled ? "opacity-60" : ""}`}
      >
        {selected ? (
          <div className="flex items-center gap-3 p-3.5">
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink"
            >
              {/* FileText icon */}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                <path d="M14 2v4a2 2 0 0 0 2 2h4" />
                <path d="M10 9H8" />
                <path d="M16 13H8" />
                <path d="M16 17H8" />
              </svg>
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-semibold text-ink-strong">
                  {selected.name}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                  {formatFileSize(selected.size)}
                </span>
              </div>

              {busy ? (
                <>
                  <div
                    role="progressbar"
                    aria-label={label}
                    className="h-1.5 overflow-hidden rounded-full bg-surface-muted"
                  >
                    <div className="h-full w-1/2 animate-pulse rounded-full bg-linear-to-r from-accent to-accent-2" />
                  </div>
                  <span className="text-xs text-ink-muted" aria-live="polite">
                    {copy.uploading}
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                  <span aria-hidden>✓</span> {copy.ready}
                </span>
              )}
            </div>

            {!busy && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={copy.clear}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-muted hover:text-ink-strong"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4"
                  aria-hidden
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 px-4 py-5 text-center sm:flex-row sm:py-3.5 sm:text-left">
            <span
              aria-hidden
              className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition duration-200 ${
                over
                  ? "-translate-y-0.5 scale-105 bg-accent text-on-ink shadow-soft"
                  : "bg-accent-soft text-accent-ink"
              }`}
            >
              {checking ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-5 animate-spin"
                >
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
              ) : (
                /* UploadCloud icon */
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-5"
                >
                  <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
                  <path d="M12 12v9" />
                  <path d="m16 16-4-4-4 4" />
                </svg>
              )}
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-semibold text-ink-strong" aria-live="polite">
                {checking ? copy.checking : over ? copy.dropActive : copy.dropTitle}
              </span>
              <span className="text-xs text-ink-muted">{copy.limits}</span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden text-xs text-ink-muted sm:inline">{copy.dropOr}</span>
              <button
                type="button"
                disabled={locked}
                onClick={() => inputRef.current?.click()}
                className="btn-ghost px-3.5 py-1.5 text-xs"
              >
                {copy.choose}
              </button>
            </div>
          </div>
        )}

        <input
          ref={inputRef}
          id={id}
          name={name}
          type="file"
          accept="application/pdf,.pdf"
          required={required && !selected}
          disabled={locked}
          tabIndex={-1}
          onChange={(e) => void inspectAndTake(e.target.files?.[0])}
          aria-label={label}
          className="sr-only"
        />
      </div>

      {busy && slow && (
        <p role="status" className="text-xs text-status-interview-ink">
          {copy.slow}
        </p>
      )}

      {shownError && !busy && (
        <p role="alert" className="flex items-start gap-1.5 text-xs font-medium text-error">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mt-0.5 size-3.5 shrink-0"
            aria-hidden
          >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
          <span>{shownError}</span>
        </p>
      )}
    </div>
  );
}

export function ResumeUploadForm({
  limitMessage,
  idPrefix = "resume",
  onUploaded,
}: {
  limitMessage: string | null;
  /** Prefix for the form's element ids, so the form can sit on a page that has another one. */
  idPrefix?: string;
  /** Called with the new CV once it is saved. */
  onUploaded?: (created: { id: string; name: string }) => void;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (prev: Parameters<typeof uploadResume>[0], formData: FormData) => {
    const res = await uploadResume(prev, formData);
    if (res?.ok) {
      form.current?.reset();
      setSelectedFile(null);
      if (res.created) onUploaded?.(res.created);
    }
    return res;
  }, undefined);
  const { t } = useI18n();
  const copy = t.resumes;

  if (limitMessage) {
    return <p className="rounded-lg bg-status-interview-soft px-3 py-2 text-sm text-status-interview-ink">{limitMessage}</p>;
  }

  const fileError = state?.errors?.file?.[0] ?? null;
  return (
    <form ref={form} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <label htmlFor={`${idPrefix}-name`} className="label">{copy.nameLabel}</label>
          <input
            id={`${idPrefix}-name`}
            name="name"
            maxLength={60}
            className="input"
            placeholder={selectedFile ? selectedFile.name.replace(/\.pdf$/i, "") : copy.namePlaceholder}
            aria-describedby={`${idPrefix}-name-help`}
          />
          <p id={`${idPrefix}-name-help`} className="mt-1 text-xs text-ink-muted">{copy.nameHelp}</p>
        </div>

        <div className="sm:col-span-7">
          <label htmlFor={`${idPrefix}-file`} className="label">{copy.fileLabel}</label>
          <PdfFileDrop
            id={`${idPrefix}-file`}
            name="file"
            label={copy.fileLabel}
            selected={selectedFile}
            onSelect={setSelectedFile}
            busy={pending}
            serverError={fileError}
            required
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending || !selectedFile} className="btn-primary">
          {pending ? copy.uploading : copy.uploadButton}
        </button>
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

export type StoredResumeAnalysisOption = {
  id: string;
  name: string;
  initialProfile: CVProfile;
};

/**
 * Collaborative AI CV Analyzer & JobFinder Skill Matching card on `/resumes`.
 * Enforces explicit privacy consent, redacts email & phone PII, and supports
 * both stored CVs and new PDF uploads via `PdfFileDrop` (Plus & Pro; Locked Preview on Free).
 */
export function ResumeAiAnalyzerCard({
  plan,
  resumes,
  aiEnabled,
  canSave,
}: {
  plan: PlanId;
  resumes: StoredResumeAnalysisOption[];
  /** GEMINI_API_KEY is set: the consent text then says the text goes to Google. */
  aiEnabled: boolean;
  /** Room left under the plan's CV limit, so an uploaded file can also be kept. */
  canSave: boolean;
}) {
  const { t } = useI18n();
  const copy = t.resumes.aiAnalyzer;
  const cvBannerCopy = t.jobfinder.cvBanner;
  const unlocked = plan !== "FREE";

  const [selectedId, setSelectedId] = useState<string>(() => resumes[0]?.id ?? "");
  const [cvDropdownOpen, setCvDropdownOpen] = useState(false);
  const [cvSearchQuery, setCvSearchQuery] = useState("");
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  // An uploaded file is kept in the CV list only when the user says so.
  const [keepUpload, setKeepUpload] = useState(true);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<{
    resumeName: string;
    profile: CVProfile;
    /** Set when Gemini was asked for but could not be used, so the local result is shown instead. */
    aiIssue?: GeminiIssue;
  } | null>(() => (resumes[0] ? { resumeName: resumes[0].name, profile: resumes[0].initialProfile } : null));
  const [pending, startTransition] = useTransition();
  const cvDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (cvDropdownRef.current && !cvDropdownRef.current.contains(e.target as Node)) {
        setCvDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const selectedResume = useMemo(
    () => resumes.find((r) => r.id === selectedId) ?? resumes[0] ?? null,
    [resumes, selectedId],
  );

  const filteredResumes = useMemo(() => {
    const q = cvSearchQuery.trim().toLowerCase();
    if (!q) return resumes;
    return resumes.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.initialProfile.skills.some((s) => s.toLowerCase().includes(q)),
    );
  }, [resumes, cvSearchQuery]);

  function handleSelectResume(id: string) {
    setSelectedId(id);
    setCvDropdownOpen(false);
    setCvSearchQuery("");
    const found = resumes.find((r) => r.id === id);
    if (found) {
      setActiveResult({ resumeName: found.name, profile: found.initialProfile });
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setUploadNote(null);
    if (!consent) {
      setError(copy.consentRequired);
      return;
    }
    const formData = new FormData(e.currentTarget);
    formData.set("consent", "true");
    if (droppedFile) {
      formData.set("file", droppedFile);
      formData.set("save", keepUpload && canSave ? "true" : "false");
    }

    startTransition(async () => {
      const res = await analyzeResumeAction(formData);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setActiveResult({ resumeName: res.resumeName, profile: res.profile, aiIssue: res.aiIssue });
      if (droppedFile) setUploadNote(res.saved ? copy.savedNote(res.resumeName) : copy.notSavedNote);
      setDroppedFile(null);
    });
  }

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="ai-cv-analyzer-title">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-linear-to-br from-accent to-accent-2 text-white shadow-soft">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
            <path d="M12 3v3m0 12v3M3 12h3m12 0h3m-2.6-6.4-2.1 2.1M8.7 15.3l-2.1 2.1m0-10.8 2.1 2.1m6.6 6.6 2.1 2.1" />
          </svg>
        </span>
        <h2 id="ai-cv-analyzer-title" className="section-title">
          {copy.title}
        </h2>
      </div>
      <p className="mt-2 text-xs text-ink-muted">{copy.subtitle}</p>

      {unlocked ? (
        <div className="mt-4 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-line bg-surface-muted/50 p-4">
            <div className="grid gap-4 sm:grid-cols-12">
              {resumes.length > 0 && (
                <div className="sm:col-span-5" ref={cvDropdownRef}>
                  <label htmlFor="ai-resume-select-btn" className="label">
                    {copy.selectLabel}
                  </label>
                  <input type="hidden" name="resumeId" value={selectedResume?.id ?? ""} />
                  <div className="relative">
                    <button
                      id="ai-resume-select-btn"
                      type="button"
                      disabled={Boolean(droppedFile)}
                      onClick={() => setCvDropdownOpen((prev) => !prev)}
                      aria-haspopup="listbox"
                      aria-expanded={cvDropdownOpen}
                      className="input flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span className="truncate font-medium text-ink-strong">
                        {selectedResume?.name}
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`size-4 shrink-0 text-ink-muted transition-transform ${cvDropdownOpen ? "rotate-180" : ""}`}
                        aria-hidden
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>

                    {cvDropdownOpen && !droppedFile && (
                      <div className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-xl border border-line bg-surface p-2 shadow-lift">
                        <input
                          type="search"
                          value={cvSearchQuery}
                          onChange={(e) => setCvSearchQuery(e.target.value)}
                          placeholder={cvBannerCopy.searchCvPlaceholder}
                          aria-label={cvBannerCopy.searchCvPlaceholder}
                          autoFocus
                          className="input mb-1.5 py-1.5 text-xs"
                        />
                        <ul role="listbox" className="max-h-60 space-y-0.5 overflow-y-auto">
                          {filteredResumes.length === 0 ? (
                            <li className="px-3 py-2.5 text-xs text-ink-muted">
                              {cvBannerCopy.noCvFound}
                            </li>
                          ) : (
                            filteredResumes.map((r) => {
                              const isSelected = r.id === selectedResume?.id;
                              return (
                                <li key={r.id} role="option" aria-selected={isSelected}>
                                  <button
                                    type="button"
                                    onClick={() => handleSelectResume(r.id)}
                                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs transition ${
                                      isSelected
                                        ? "bg-accent-soft font-medium text-accent-ink"
                                        : "text-ink hover:bg-surface-muted"
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate">{r.name}</p>
                                      <p className="truncate text-[11px] tabular-nums text-ink-muted">
                                        {r.initialProfile.skills.slice(0, 3).join(", ")}
                                      </p>
                                    </div>
                                    {isSelected && <span aria-hidden className="shrink-0">✓</span>}
                                  </button>
                                </li>
                              );
                            })
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className={resumes.length === 0 ? "sm:col-span-12" : "sm:col-span-7"}>
                <label htmlFor="ai-resume-file" className="label">
                  {copy.uploadAndAnalyzeLabel}
                </label>
                <PdfFileDrop
                  id="ai-resume-file"
                  name="file"
                  label={copy.uploadAndAnalyzeLabel}
                  selected={droppedFile}
                  onSelect={setDroppedFile}
                  busy={pending}
                />
                {droppedFile && (
                  <div className="mt-2.5 text-xs text-ink-secondary">
                    {canSave ? (
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={keepUpload}
                          onChange={(e) => setKeepUpload(e.target.checked)}
                          className="size-4 shrink-0 rounded border-line-strong accent-accent"
                        />
                        {copy.saveUpload}
                      </label>
                    ) : (
                      <p>{copy.saveUploadFull}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  if (e.target.checked) setError(null);
                }}
                className="mt-0.5 size-4 shrink-0 rounded border-line-strong accent-accent"
              />
              <span>{aiEnabled ? copy.consentLabelAi : copy.consentLabel}</span>
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={pending} className="btn-primary text-xs">
                {pending ? copy.analyzing : copy.analyzeStoredButton}
              </button>
              {error && (
                <p role="alert" className="text-xs text-error">
                  {error}
                </p>
              )}
            </div>
          </form>

          {activeResult ? (
            <div className="space-y-4 rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink-strong">{activeResult.resumeName}</p>
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-ink">
                  {copy.analyzedBadge(activeResult.profile.source ?? "local")}
                </span>
              </div>

              {uploadNote && (
                <p role="status" className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-ink-secondary">
                  {uploadNote}
                </p>
              )}

              {activeResult.aiIssue && (
                <p role="status" className="rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100">
                  {copy.aiIssue[activeResult.aiIssue]}
                </p>
              )}

              {activeResult.profile.readable === false ? (
                <p role="status" className="rounded-lg bg-surface-muted px-3 py-2.5 text-sm text-ink-secondary">
                  {copy.unreadable}
                </p>
              ) : (
              <>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {copy.summaryTitle}
                </h3>
                <p className="mt-1 text-sm text-ink-secondary">{activeResult.profile.summary}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide tabular-nums text-ink-muted">
                  {copy.skillsTitle(activeResult.profile.skills.length)}
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeResult.profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-ink"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {(
                [
                  [copy.experienceTitle, activeResult.profile.experienceSummary],
                  [copy.educationTitle, activeResult.profile.educationSummary],
                ] as const
              ).map(([title, text]) =>
                text ? (
                  <div key={title}>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h3>
                    <p className="mt-1 text-sm text-ink-secondary">{text}</p>
                  </div>
                ) : null,
              )}

              {activeResult.profile.preferredRoles.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    {copy.rolesTitle}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {activeResult.profile.preferredRoles.map((role) => (
                      <span
                        key={role}
                        className="rounded-md bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink-secondary"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              </>
              )}

              {JOBFINDER_READY && (
                <div className="border-t border-line pt-3">
                  <Link href="/jobs" className="text-xs font-semibold text-accent-ink hover:underline">
                    {copy.openJobFinder}
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-ink-muted">{copy.noSkillsYet}</p>
          )}
        </div>
      ) : (
        <div className="relative mt-4 overflow-hidden rounded-xl border border-line">
          <div aria-hidden className="space-y-3 p-4 opacity-60 blur-[2px]">
            <div className="h-3 w-40 rounded bg-surface-muted" />
            <div className="flex flex-wrap gap-1.5">
              {["React", "TypeScript", "Next.js", "PostgreSQL", "Tailwind CSS", "Node.js"].map((sk) => (
                <span key={sk} className="rounded-md bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-ink">
                  {sk}
                </span>
              ))}
            </div>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/75 p-4 text-center backdrop-blur-[1px]">
            <p className="max-w-sm text-sm text-ink-secondary">{copy.locked}</p>
            <Link href="/plans" className="btn-primary px-4 py-1.5 text-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
                <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              {copy.upgrade}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Tabbed switcher on `/resumes` that houses both the "Which CV gets interviews"
 * funnel card and the "AI CV Analyzer & JobFinder Matching" card inside one
 * navigable section using the Harbor design system pill tabs.
 */
export function ResumeIntelligenceTabs({
  hasPerformanceCard,
  performanceCard,
  analyzerCard,
}: {
  hasPerformanceCard: boolean;
  performanceCard: React.ReactNode;
  analyzerCard: React.ReactNode;
}) {
  const { t } = useI18n();
  const tabsCopy = t.resumes.tabs;
  const [activeTab, setActiveTab] = useState<"performance" | "analyzer">(
    hasPerformanceCard ? "performance" : "analyzer",
  );

  const currentTab = hasPerformanceCard ? activeTab : "analyzer";

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label={tabsCopy.label}
        className="flex w-full gap-1.5 rounded-2xl border border-line/80 bg-surface p-1.5 shadow-soft"
      >
        {hasPerformanceCard && (
          <button
            type="button"
            role="tab"
            aria-selected={currentTab === "performance"}
            aria-controls="resume-tab-panel-performance"
            id="resume-tab-btn-performance"
            onClick={() => setActiveTab("performance")}
            className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-medium transition sm:gap-2 sm:px-4 sm:text-sm ${
              currentTab === "performance"
                ? "bg-accent-soft text-accent-ink"
                : "text-ink-muted hover:bg-surface-muted hover:text-ink-strong"
            }`}
          >
            <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-linear-to-br from-status-interview to-status-offer text-white">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="size-3" aria-hidden>
                <path d="M3 4h18l-7 8v6l-4 2v-8z" />
              </svg>
            </span>
            <span className="min-w-0 truncate">{tabsCopy.performance}</span>
          </button>
        )}

        <button
          type="button"
          role="tab"
          aria-selected={currentTab === "analyzer"}
          aria-controls="resume-tab-panel-analyzer"
          id="resume-tab-btn-analyzer"
          onClick={() => setActiveTab("analyzer")}
          className={`inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-medium transition sm:gap-2 sm:px-4 sm:text-sm ${
            currentTab === "analyzer"
              ? "bg-accent-soft text-accent-ink"
              : "text-ink-muted hover:bg-surface-muted hover:text-ink-strong"
          }`}
        >
          <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-linear-to-br from-accent to-accent-2 text-white">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="size-3" aria-hidden>
              <path d="M12 3v3m0 12v3M3 12h3m12 0h3m-2.6-6.4-2.1 2.1M8.7 15.3l-2.1 2.1m0-10.8 2.1 2.1m6.6 6.6 2.1 2.1" />
            </svg>
          </span>
          <span className="min-w-0 truncate">{tabsCopy.analyzer}</span>
        </button>
      </div>

      {currentTab === "performance" && hasPerformanceCard ? (
        <div
          id="resume-tab-panel-performance"
          role="tabpanel"
          aria-labelledby="resume-tab-btn-performance"
        >
          {performanceCard}
        </div>
      ) : (
        <div
          id="resume-tab-panel-analyzer"
          role="tabpanel"
          aria-labelledby="resume-tab-btn-analyzer"
        >
          {analyzerCard}
        </div>
      )}
    </div>
  );
}
