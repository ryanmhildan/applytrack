"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { importApplications, type ImportResult } from "@/actions/import";
import { IMPORT_MAX_BYTES, decideImport, normalizeHeader, readImport, type ImportOutcome, type ImportPlan, type ImportRow } from "@/lib/application-csv";
import { STATUS_META } from "@/lib/domain";
import { useI18n } from "@/i18n/client";

type Ready = Extract<ImportPlan, { ok: true }>;
type State =
  | { phase: "idle"; error?: string }
  | { phase: "preview"; name: string; text: string; plan: Ready }
  | { phase: "done"; result: Extract<ImportResult, { ok: true }> };

/** Rows shown in the preview table; the rest are summed up. */
const PREVIEW_ROWS = 50;

/** File text as UTF-8, or as Windows-1252 when Excel saved it in the old "CSV" format. */
async function readText(file: File) {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function ImportWizard({
  existingKeys,
  resumeKeys,
  room,
  plan,
}: {
  /** duplicateKey() of every application already in the account. */
  existingKeys: string[];
  /** normalizeHeader() of the user's CV names, to warn about unknown ones. */
  resumeKeys: string[];
  /** Applications the plan still allows; null = unlimited. */
  room: number | null;
  plan: { label: string; max: number | null };
}) {
  const { t, intl } = useI18n();
  const copy = t.csv.page;
  const [state, setState] = useState<State>({ phase: "idle" });
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [pending, startTransition] = useTransition();

  const existing = useMemo(() => new Set(existingKeys), [existingKeys]);
  const resumes = useMemo(() => new Set(resumeKeys), [resumeKeys]);
  const decision = state.phase === "preview" ? decideImport(state.plan.rows, existing, room, skipDuplicates) : null;

  const planError = (plan: Extract<ImportPlan, { ok: false }>) =>
    plan.error === "missingColumns"
      ? copy.errors.missingColumns((plan.missing ?? []).map((f) => t.csv.fields[f]).join(" & "))
      : copy.errors[plan.error];

  async function open(file: File | undefined) {
    if (!file) return;
    if (!/\.(csv|txt)$/i.test(file.name) && !/csv|text\/plain/.test(file.type)) return setState({ phase: "idle", error: copy.errors.notCsv });
    if (file.size > IMPORT_MAX_BYTES) return setState({ phase: "idle", error: copy.errors.tooBig });
    const text = await readText(file);
    const plan = readImport(text);
    setState(plan.ok ? { phase: "preview", name: file.name, text, plan } : { phase: "idle", error: planError(plan) });
  }

  function submit() {
    if (state.phase !== "preview") return;
    const { text } = state;
    startTransition(async () => {
      const result = await importApplications(text, skipDuplicates);
      if (result.ok) setState({ phase: "done", result });
      else
        setState({
          phase: "idle",
          error:
            result.error === "demo"
              ? t.settings.demoLocked
              : result.error === "missingColumns"
                ? copy.errors.missingColumns(`${t.csv.fields.company} & ${t.csv.fields.role}`)
                : copy.errors[result.error],
        });
    });
  }

  if (state.phase === "done") {
    const { imported, duplicates, invalid, overLimit } = state.result;
    const skipped = duplicates + invalid + overLimit;
    return (
      <section className="card p-8 text-center" role="status">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-status-offer-soft text-status-offer-ink">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="size-6" aria-hidden>
            <path d="m5 12 5 5L20 7" />
          </svg>
        </span>
        <h2 className="mt-4 text-lg font-semibold text-ink-strong">{copy.doneTitle(imported)}</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          {copy.doneBody} {skipped > 0 && copy.doneSkipped(skipped)}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/board" className="btn-primary">{copy.toBoard}</Link>
          <button type="button" className="btn-ghost" onClick={() => setState({ phase: "idle" })}>{copy.again}</button>
        </div>
      </section>
    );
  }

  if (state.phase === "idle") {
    return (
      <section className="card space-y-4 p-5 sm:p-6">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            open(e.dataTransfer.files[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
            dragging ? "border-accent bg-accent-soft" : "border-line hover:border-line-hover hover:bg-surface-muted/50"
          }`}
        >
          <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-6" aria-hidden>
              <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
            </svg>
          </span>
          <span className="font-medium text-ink-strong">{copy.choose}</span>
          <span className="text-sm text-ink-muted">{copy.drop}</span>
          <input
            id="import-file"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              open(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {state.error && (
          <p role="alert" className="field-error">
            {state.error}
          </p>
        )}
        <p className="text-xs text-ink-muted">{copy.fileHelp}</p>
        <p className="text-xs text-ink-muted">
          {copy.columnsHelp}{" "}
          <a href="/applications/import/template" download className="font-medium text-accent-ink hover:underline">
            {copy.templateLink}
          </a>
        </p>
      </section>
    );
  }

  const { plan: file } = state;
  const shown = file.rows.slice(0, PREVIEW_ROWS);
  const date = new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeZone: "UTC" });
  const count = decision!.create.length;

  return (
    <div className="space-y-4">
      <section className="card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm font-medium text-ink-strong">{copy.fileName(state.name, file.rows.length)}</p>
          <button type="button" className="text-sm font-medium text-accent-ink hover:underline" onClick={() => setState({ phase: "idle" })}>
            {copy.otherFile}
          </button>
        </div>

        <div>
          <h2 className="text-xs font-medium uppercase tracking-wide text-ink-muted">{copy.columnsTitle}</h2>
          <ul className="mt-2 flex flex-wrap gap-2 text-xs">
            {file.headers.map((h, i) => {
              const field = file.columns[i];
              return (
                <li key={`${i}-${h}`} className={`rounded-full px-2.5 py-1 ${field ? "bg-accent-soft text-accent-ink" : "bg-surface-muted text-ink-muted"}`}>
                  {h || "–"} → {field ? t.csv.fields[field] : copy.ignored}
                </li>
              );
            })}
          </ul>
        </div>

        <ul className="space-y-1 text-sm">
          <li className="font-medium text-ink-strong">{copy.ready(count)}</li>
          {decision!.duplicates > 0 && <li className="text-ink-secondary">{copy.duplicates(decision!.duplicates)}</li>}
          {decision!.invalid > 0 && <li className="text-ink-secondary">{copy.invalid(decision!.invalid)}</li>}
          {decision!.overLimit > 0 && (
            <li className="text-danger">
              {copy.overLimit(decision!.overLimit, plan.label, plan.max ?? 0)}{" "}
              <Link href="/settings" className="font-medium underline underline-offset-2">{copy.upgrade}</Link>
            </li>
          )}
        </ul>

        <label className="flex items-start gap-2.5 text-sm text-ink-secondary">
          <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} className="mt-0.5 size-4 accent-accent" />
          {copy.skipDuplicates}
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" disabled={pending || count === 0} onClick={submit}>
            {pending ? copy.importing : count === 0 ? copy.nothing : copy.submit(count)}
          </button>
        </div>
      </section>

      <section className="card overflow-hidden" aria-labelledby="import-preview">
        <h2 id="import-preview" className="section-title px-5 pt-5">{copy.previewTitle}</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th scope="col" className="w-14 px-5 py-2 font-medium">{copy.line}</th>
                <th scope="col" className="px-2 py-2 font-medium">{t.csv.fields.company}</th>
                <th scope="col" className="px-2 py-2 font-medium">{t.csv.fields.role}</th>
                <th scope="col" className="px-2 py-2 font-medium">{t.csv.fields.status}</th>
                <th scope="col" className="px-2 py-2 font-medium">{t.csv.fields.appliedAt}</th>
                <th scope="col" className="px-5 py-2 font-medium"><span className="sr-only">{copy.skipped.invalid}</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <PreviewRow key={row.line} row={row} outcome={decision!.outcome.get(row.line)!} resumes={resumes} date={date} />
              ))}
            </tbody>
          </table>
        </div>
        {file.rows.length > PREVIEW_ROWS && <p className="px-5 py-3 text-xs text-ink-muted">{copy.previewMore(file.rows.length - PREVIEW_ROWS)}</p>}
      </section>
    </div>
  );
}

function PreviewRow({ row, outcome, resumes, date }: { row: ImportRow; outcome: ImportOutcome; resumes: Set<string>; date: Intl.DateTimeFormat }) {
  const { t } = useI18n();
  const copy = t.csv.page;
  const skipped = outcome !== "create";
  const notes = row.ok
    ? [...row.warnings, ...(row.data.cv && !resumes.has(normalizeHeader(row.data.cv)) ? (["cv"] as const) : [])].map((w) => copy.warnings[w])
    : row.problems.map((p) => copy.problems[p]);

  return (
    <tr className={`border-b border-line/60 last:border-0 ${skipped ? "text-ink-faint" : ""}`}>
      <td className="px-5 py-2.5 tabular-nums text-ink-muted">{row.line}</td>
      <td className="max-w-48 truncate px-2 py-2.5 font-medium">{(row.ok ? row.data.company : row.company) || "–"}</td>
      <td className="max-w-48 truncate px-2 py-2.5">{(row.ok ? row.data.role : row.role) || "–"}</td>
      <td className="px-2 py-2.5">
        {row.ok ? (
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${skipped ? "bg-surface-muted" : STATUS_META[row.data.status].badge}`}>
            {STATUS_META[row.data.status].label}
          </span>
        ) : (
          "–"
        )}
      </td>
      <td className="whitespace-nowrap px-2 py-2.5 tabular-nums">{row.ok && row.data.appliedAt ? date.format(row.data.appliedAt) : "–"}</td>
      <td className="px-5 py-2.5 text-xs">
        {skipped && <span className="mr-2 font-medium text-ink-muted">{copy.skipped[outcome]}</span>}
        {notes.length > 0 && <span className={skipped ? "" : "text-status-interview-ink"}>{notes.join(", ")}</span>}
      </td>
    </tr>
  );
}
