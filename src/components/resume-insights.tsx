import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries";
import type { ResumeHighlight, ResumeStat } from "@/lib/resumes";

type Copy = Dictionary["resumes"]["compare"];

export type ResumeRow = { id: string; name: string; stat: ResumeStat };

// Funnel segments, left to right: the further an application got, the further left.
const SEGMENTS = [
  { key: "offers", color: "bg-status-offer" },
  { key: "interviewOnly", color: "bg-status-interview" },
  { key: "rejected", color: "bg-status-rejected" },
  { key: "waiting", color: "bg-status-applied/45" },
] as const;

const segmentCounts = (s: ResumeStat) => ({ offers: s.offers, interviewOnly: s.interviews - s.offers, rejected: s.rejected, waiting: s.waiting });

/**
 * "Which CV gets me interviews?": every plan gets the one-line takeaway; Plus and
 * Pro get the funnel per CV against all sent applications, Free a locked preview.
 */
export function ResumeInsights({
  rows,
  names,
  overall,
  highlight,
  full,
  copy,
}: {
  /** Per-CV funnels, Plus and Pro only (empty for Free). */
  rows: ResumeRow[];
  /** CV names by id, for the takeaway. */
  names: Record<string, string>;
  overall: ResumeStat;
  highlight: ResumeHighlight;
  full: boolean;
  copy: Copy;
}) {
  const name = (id: string) => names[id] ?? "";

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="resume-compare">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-linear-to-br from-status-interview to-status-offer text-white shadow-soft">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
            <path d="M3 4h18l-7 8v6l-4 2v-8z" />
          </svg>
        </span>
        <h2 id="resume-compare" className="section-title">{copy.title}</h2>
      </div>
      <p className="mt-2 text-xs text-ink-muted">{copy.hint}</p>

      <p className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-ink">
        {highlight.kind === "best" ? (
          <>
            {copy.best(name(highlight.id), highlight.rate, highlight.overall)}
            {highlight.runnerUp && ` ${copy.runnerUp(name(highlight.runnerUp.id), highlight.runnerUp.rate)}`}
          </>
        ) : (
          copy.notEnough(highlight.needed)
        )}
      </p>

      {full ? (
        <div className="mt-5">
          <ul className="space-y-5">
            {rows.map((r) => (
              <FunnelRow key={r.id} label={r.name} stat={r.stat} copy={copy} best={highlight.kind === "best" && highlight.id === r.id} />
            ))}
            <FunnelRow label={copy.overall} stat={overall} copy={copy} muted />
          </ul>
          <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-4 text-xs text-ink-muted" aria-label={copy.legendLabel}>
            {SEGMENTS.map((seg) => (
              <li key={seg.key} className="flex items-center gap-1.5">
                <span aria-hidden className={`size-2.5 rounded-sm ${seg.color}`} />
                {copy.legend[seg.key]}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="relative mt-4 overflow-hidden rounded-xl border border-line">
          {/* Placeholder rows only: no real numbers are sent to Free accounts. */}
          <div aria-hidden className="space-y-4 p-4 opacity-60 blur-[2px]">
            {[
              [14, 43, 14, 29],
              [0, 14, 43, 43],
            ].map((widths, i) => (
              <div key={i} className="space-y-2">
                <span className="block h-3 w-32 rounded bg-surface-muted" />
                <span className="flex h-3 overflow-hidden rounded-full bg-surface-muted">
                  {widths.map((w, j) => (
                    <span key={j} className={SEGMENTS[j].color} style={{ width: `${w}%` }} />
                  ))}
                </span>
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

function FunnelRow({ label, stat, copy, best, muted }: { label: string; stat: ResumeStat; copy: Copy; best?: boolean; muted?: boolean }) {
  const counts = segmentCounts(stat);
  return (
    <li>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className={`flex min-w-0 items-center gap-2 text-sm ${muted ? "text-ink-secondary" : "font-medium text-ink-strong"}`}>
          <span className="truncate">{label}</span>
          {best && <span className="shrink-0 rounded-full bg-status-offer-soft px-2 py-0.5 text-xs font-medium text-status-offer-ink">{copy.bestBadge}</span>}
          {!muted && !stat.reliable && <span className="shrink-0 text-xs font-normal text-ink-faint">{copy.fewData}</span>}
        </p>
        <p className="text-xs text-ink-muted">{copy.sent(stat.sent)}</p>
      </div>

      <div
        className="mt-2 flex h-3 overflow-hidden rounded-full bg-surface-muted"
        role="img"
        aria-label={copy.barLabel(label, counts.offers, counts.interviewOnly, counts.rejected, counts.waiting)}
      >
        {SEGMENTS.map((seg) =>
          counts[seg.key] > 0 ? (
            <span
              key={seg.key}
              className={`h-full ${seg.color} ${muted ? "opacity-60" : ""} [&:not(:last-child)]:border-r-2 [&:not(:last-child)]:border-surface`}
              style={{ width: `${(counts[seg.key] / stat.sent) * 100}%` }}
              title={`${copy.legend[seg.key]}: ${counts[seg.key]}`}
            />
          ) : null,
        )}
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
        <Metric label={copy.interviewRate} value={`${stat.interviewRate}%`} strong={!muted} />
        <Metric label={copy.responseRate} value={`${stat.responseRate}%`} />
        <Metric label={copy.offers} value={String(stat.offers)} />
        <Metric label={copy.replyTime} value={stat.replyDays === null ? "–" : copy.days(stat.replyDays)} />
      </dl>
    </li>
  );
}

function Metric({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2 sm:block">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={`tabular-nums ${strong ? "text-sm font-semibold text-ink-strong" : "font-medium text-ink-secondary"}`}>{value}</dd>
    </div>
  );
}
