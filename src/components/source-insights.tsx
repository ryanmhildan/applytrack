import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries";
import type { PlanId } from "@/lib/plans";
import type { Highlight, SourceStat } from "@/lib/source-insights";
import { SourceLogo } from "./source-logo";

type Copy = Dictionary["dashboard"]["sources"];

/**
 * Dashboard card: which job boards answer the user. Every plan gets the one-line
 * takeaway; Plus and Pro get the table, Free sees a locked preview instead.
 */
export function SourceInsights({ rows, highlight, plan, copy, style }: { rows: SourceStat[]; highlight: Highlight; plan: PlanId; copy: Copy; style?: React.CSSProperties }) {
  const full = plan !== "FREE";
  const label = (row: SourceStat) =>
    row.kind === "referral" ? copy.referral : row.kind === "website" ? copy.website : row.kind === "unknown" ? copy.unknown : row.name;

  return (
    <section className="animate-reveal card p-5 sm:p-6" style={style}>
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-linear-to-br from-accent to-status-offer text-white shadow-soft">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
            <path d="M3 3v18h18M7 15l4-4 3 3 5-6" />
          </svg>
        </span>
        <h2 className="section-title">{copy.title}</h2>
      </div>
      <p className="mt-2 text-xs text-ink-muted">{copy.hint}</p>

      <p className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-ink">
        {highlight.kind === "best" ? (
          <>
            {copy.best(label(highlight.best), highlight.best.responseRate, highlight.overallRate)}
            {highlight.runnerUp && ` ${copy.runnerUp(label(highlight.runnerUp), highlight.runnerUp.responseRate)}`}
          </>
        ) : (
          copy.notEnough(highlight.needed)
        )}
      </p>

      {full ? (
        <div className="mt-4">
          <table className="w-full table-fixed text-sm" aria-label={copy.tableLabel}>
            <thead>
              <tr className="text-left text-xs font-medium text-ink-muted">
                <th scope="col" className="w-auto py-2 pr-3 font-medium">{copy.source}</th>
                <th scope="col" className="w-16 px-2 py-2 text-right font-medium">{copy.sent}</th>
                <th scope="col" className="w-32 px-2 py-2 font-medium sm:w-44">{copy.response}</th>
                <th scope="col" className="hidden w-20 px-2 py-2 text-right font-medium sm:table-cell">{copy.interview}</th>
                <th scope="col" className="hidden w-16 py-2 pl-2 text-right font-medium sm:table-cell">{copy.offers}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} className="border-t border-line">
                  <th scope="row" className="py-2.5 pr-3 text-left font-normal">
                    <span className="flex min-w-0 items-center gap-2.5">
                      {row.source ? <SourceLogo source={{ ...row.source, name: label(row) }} /> : <span aria-hidden className="size-6 shrink-0 rounded-md bg-surface-muted" />}
                      <span className="truncate font-medium text-ink-strong">{label(row)}</span>
                      {!row.reliable && row.sent > 0 && <span className="hidden shrink-0 text-xs text-ink-faint sm:inline">{copy.fewData}</span>}
                    </span>
                  </th>
                  <td className="px-2 py-2.5 text-right tabular-nums text-ink-secondary">{row.sent}</td>
                  <td className="px-2 py-2.5">
                    {row.sent > 0 ? (
                      <span className="flex items-center gap-2">
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                          <span
                            className={`block h-full rounded-full ${row.reliable ? "bg-linear-to-r from-accent to-accent-2" : "bg-accent/40"}`}
                            style={{ width: `${row.responseRate}%` }}
                          />
                        </span>
                        <span className="w-10 text-right font-medium tabular-nums text-ink-strong">{row.responseRate}%</span>
                      </span>
                    ) : (
                      <span className="text-ink-faint">–</span>
                    )}
                  </td>
                  <td className="hidden px-2 py-2.5 text-right tabular-nums text-ink-secondary sm:table-cell">{row.sent > 0 ? `${row.interviewRate}%` : "–"}</td>
                  <td className="hidden py-2.5 pl-2 text-right tabular-nums text-ink-secondary sm:table-cell">{row.offers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative mt-4 overflow-hidden rounded-xl border border-line">
          {/* Placeholder rows only: no real numbers are sent to Free accounts. */}
          <div aria-hidden className="space-y-3 p-4 opacity-60 blur-[2px]">
            {[72, 48, 30].map((w) => (
              <div key={w} className="flex items-center gap-3">
                <span className="size-6 shrink-0 rounded-md bg-surface-muted" />
                <span className="h-3 w-24 rounded bg-surface-muted" />
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <span className="block h-full rounded-full bg-linear-to-r from-accent to-accent-2" style={{ width: `${w}%` }} />
                </span>
                <span className="h-3 w-8 rounded bg-surface-muted" />
              </div>
            ))}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/70 p-4 text-center backdrop-blur-[1px]">
            <p className="max-w-sm text-sm text-ink-secondary">{copy.locked}</p>
            <Link href="/settings" className="btn-primary px-4 py-1.5 text-sm">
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
