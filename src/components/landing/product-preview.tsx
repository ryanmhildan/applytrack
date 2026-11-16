import { STATUSES, STATUS_META, type Status } from "@/lib/domain";
import type { Dictionary } from "@/i18n/dictionaries";
import { Icon } from "./icons";
import { StatusIcon } from "../status-icon";

// Sample cards for the hero illustration (fictional companies).
const SAMPLE: Record<Status, { company: string; role: string }[]> = {
  WISHLIST: [
    { company: "Gotong Royong", role: "Software Engineer" },
    { company: "Tambak Pintar", role: "Platform Engineer" },
  ],
  APPLIED: [
    { company: "Jelajah Travel", role: "Frontend Engineer" },
    { company: "Bayarin", role: "Full-stack Engineer" },
    { company: "Belajar.id", role: "Mobile Engineer" },
  ],
  INTERVIEW: [
    { company: "Nusantara Commerce", role: "Backend Engineer" },
    { company: "Kantorku", role: "Backend Engineer" },
  ],
  OFFER: [{ company: "Ojekin", role: "Software Engineer" }],
  REJECTED: [{ company: "Lapak Kita", role: "Software Engineer" }],
};

/** Decorative product screenshot made of markup. Hidden from assistive tech. */
export function ProductPreview({ copy }: { copy: Dictionary["landing"]["preview"] }) {
  return (
    <div className="relative" aria-hidden>
      {/* Glow behind the window */}
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-accent/20 via-status-interview/10 to-status-applied/15 blur-2xl" />

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-line bg-surface-muted/70 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-status-rejected/70" />
          <span className="size-2.5 rounded-full bg-status-interview/80" />
          <span className="size-2.5 rounded-full bg-status-offer/80" />
          <span className="mx-auto rounded-md bg-surface px-3 py-0.5 text-[10px] text-ink-muted">{copy.label}</span>
        </div>

        <div className="space-y-3 p-3 sm:p-4">
          {/* KPI row */}
          <div className="grid grid-cols-3 gap-2">
            {["11", "56%", "33%"].map((value, i) => [copy.kpis[i], value]).map(([label, value]) => (
              <div key={label} className="rounded-xl border border-line bg-surface p-2.5">
                <p className="text-[10px] text-ink-muted">{label}</p>
                <p className="text-lg font-semibold tabular-nums text-ink-strong">{value}</p>
              </div>
            ))}
          </div>

          {/* Board */}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {STATUSES.map((s, i) => (
              <div key={s} className={`rounded-xl bg-surface-muted p-1.5 ${i > 2 ? "hidden sm:block" : ""}`}>
                <div className="mb-1.5 flex items-center gap-1 px-1 text-[10px] font-medium text-ink-strong">
                  <StatusIcon status={s} className="size-3.5 rounded" />
                  {STATUS_META[s].label}
                </div>
                <div className="space-y-1.5">
                  {SAMPLE[s].map((c, j) => (
                    <div
                      key={c.company}
                      className={`rounded-lg border bg-surface p-1.5 shadow-soft ${
                        s === "INTERVIEW" && j === 0 ? "border-accent/50 ring-2 ring-accent/15" : "border-line"
                      }`}
                    >
                      <p className="truncate text-[10px] font-medium text-ink-strong">{c.company}</p>
                      <p className="truncate text-[9px] text-ink-muted">{c.role}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating: upcoming interview */}
      <div className="animate-float absolute -right-3 -top-12 hidden w-60 rounded-2xl border border-line bg-surface/95 p-3 shadow-lift backdrop-blur sm:block lg:-right-8">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-xl bg-status-interview-soft text-status-interview-ink">
            <Icon name="calendar" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] text-ink-muted">{copy.interviewTomorrow}</p>
            <p className="truncate text-sm font-medium text-ink-strong">Nusantara Commerce</p>
          </div>
        </div>
      </div>

      {/* Floating: follow-up reminder */}
      <div className="animate-float-slow absolute -bottom-6 -left-3 hidden w-56 rounded-2xl border border-line bg-surface/95 p-3 shadow-lift backdrop-blur sm:block lg:-left-10">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
            <Icon name="bell" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] text-ink-muted">{copy.followUp}</p>
            <p className="truncate text-sm font-medium text-ink-strong">Belajar.id</p>
          </div>
        </div>
      </div>
    </div>
  );
}
