"use client";

import { useActionState } from "react";
import Link from "next/link";
import { STATUSES, STATUS_META, type Status } from "@/lib/domain";
import type { FormState } from "@/lib/validation";
import { useI18n } from "@/i18n/client";

export type ApplicationDefaults = {
  company?: string;
  role?: string;
  location?: string | null;
  source?: string | null;
  jobUrl?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  status?: Status;
  appliedAt?: string | null; // yyyy-mm-dd
  resumeId?: string | null;
  /** The job ad read by an import; sent along unseen and kept for the cover letter. */
  jobDescription?: string | null;
};

export type ResumeOption = { id: string; name: string };

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

export function ApplicationForm({
  action,
  defaults = {},
  submitLabel,
  version = "",
  resumes = [],
}: {
  action: Action;
  /** The user's CVs, for the "CV sent" picker. */
  resumes?: ResumeOption[];
  defaults?: ApplicationDefaults;
  submitLabel: string;
  /** Changes when the record changes on the server (e.g. updatedAt). */
  version?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const { t } = useI18n();
  const f = t.application.fields;
  // After a failed submit, show what the user typed instead of the originals.
  const v = state?.ok ? undefined : state?.values;
  const val = (name: keyof ApplicationDefaults) => (v ? v[name] ?? "" : (defaults[name] ?? ""));
  const err = (name: string) =>
    state?.errors?.[name]?.[0] && <p className="field-error">{state.errors[name]![0]}</p>;

  return (
    // Remount the fields when a new result arrives or the record changes on the
    // server, so defaultValue is applied again.
    <form key={`${version}:${JSON.stringify(v ?? null)}`} action={formAction} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="company" className="label">{f.company}</label>
          <input id="company" name="company" className="input" defaultValue={val("company")} required />
          {err("company")}
        </div>
        <div>
          <label htmlFor="role" className="label">{f.role}</label>
          <input id="role" name="role" className="input" defaultValue={val("role")} required />
          {err("role")}
        </div>
        <div>
          <label htmlFor="location" className="label">{f.location}</label>
          <input id="location" name="location" className="input" placeholder={f.locationPlaceholder} defaultValue={val("location")} />
          {err("location")}
        </div>
        <div>
          <label htmlFor="source" className="label">{f.source}</label>
          <input id="source" name="source" className="input" placeholder={f.sourcePlaceholder} defaultValue={val("source")} />
          {err("source")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="jobUrl" className="label">{f.jobUrl}</label>
          <input id="jobUrl" name="jobUrl" type="url" className="input" placeholder="https://" defaultValue={val("jobUrl")} />
          {err("jobUrl")}
        </div>
        <div>
          <label htmlFor="salaryMin" className="label">{f.salaryMin}</label>
          <input id="salaryMin" name="salaryMin" type="number" min={0} step={100000} className="input" defaultValue={val("salaryMin")} />
          {err("salaryMin")}
        </div>
        <div>
          <label htmlFor="salaryMax" className="label">{f.salaryMax}</label>
          <input id="salaryMax" name="salaryMax" type="number" min={0} step={100000} className="input" defaultValue={val("salaryMax")} />
          {err("salaryMax")}
        </div>
        <div>
          <label htmlFor="status" className="label">{f.status}</label>
          <select id="status" name="status" className="input" defaultValue={val("status") || "WISHLIST"}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_META[s].label}</option>
            ))}
          </select>
          {err("status")}
        </div>
        <div>
          <label htmlFor="appliedAt" className="label">{f.appliedAt}</label>
          <input id="appliedAt" name="appliedAt" type="date" className="input" defaultValue={val("appliedAt")} />
          {err("appliedAt")}
        </div>
        <div className="sm:col-span-2">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="resumeId" className="label">{f.resume}</label>
            <Link href="/resumes" className="text-xs font-medium text-accent-ink hover:underline">
              {f.resumeManage}
            </Link>
          </div>
          {resumes.length ? (
            <select id="resumeId" name="resumeId" className="input" defaultValue={val("resumeId") || ""}>
              <option value="">{f.resumeNone}</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          ) : (
            <Link href="/resumes" className="input flex items-center text-ink-muted hover:text-ink-strong">
              {f.resumeEmpty}
            </Link>
          )}
        </div>
      </div>

      {defaults.jobDescription && (
        <>
          <input type="hidden" name="jobDescription" value={defaults.jobDescription} />
          <p className="text-xs text-ink-muted">{f.descriptionKept}</p>
        </>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? t.common.saving : submitLabel}
        </button>
        {state?.message && (
          <p role="status" className={state.ok ? "text-sm text-success" : "text-sm text-error"}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
