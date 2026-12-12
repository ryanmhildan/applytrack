import { STATUSES, STATUS_META, type Status } from "@/lib/domain";
import { detectJobSource } from "@/lib/job-sources";
import type { Dictionary } from "@/i18n/dictionaries";
import { Icon } from "./icons";
import { StatusIcon } from "../status-icon";
import { SourceLogo } from "../source-logo";
import { AtraTile, AtraWordmark } from "../brand";

type SampleCard = { company: string; role: string; location: string; source: string };

// The demo account's board in miniature (fictional companies), same columns,
// cards and source logos as the real one. Counts match the demo data.
const SAMPLE: Record<Status, { count: number; cards: SampleCard[] }> = {
  WISHLIST: {
    count: 3,
    cards: [
      { company: "Gotong Royong", role: "Software Engineer", location: "Remote", source: "Website" },
      { company: "Tambak Pintar", role: "Platform Engineer", location: "Bandung", source: "Kalibrr" },
      { company: "Panen Raya", role: "Junior Web Developer", location: "Malang · Remote", source: "KitaLulus" },
    ],
  },
  APPLIED: {
    count: 10,
    cards: [
      { company: "Jelajah Travel", role: "Frontend Engineer", location: "Tangerang", source: "Website" },
      { company: "Bayarin", role: "Full-stack Engineer", location: "Remote", source: "Glints" },
      { company: "Belajar.id", role: "Mobile Engineer", location: "Jakarta", source: "JobStreet" },
    ],
  },
  INTERVIEW: {
    count: 5,
    cards: [
      { company: "Nusantara Commerce", role: "Backend Engineer", location: "Jakarta", source: "LinkedIn" },
      { company: "Kantorku", role: "Backend Engineer (Go)", location: "Yogyakarta · Hybrid", source: "LinkedIn" },
      { company: "Kopi Kenangan Rasa", role: "DevOps Engineer", location: "Jakarta", source: "Dealls" },
    ],
  },
  OFFER: {
    count: 1,
    cards: [{ company: "Ojekin", role: "Software Engineer", location: "Jakarta · Hybrid", source: "Referral" }],
  },
  REJECTED: {
    count: 4,
    cards: [
      { company: "Lapak Kita", role: "Software Engineer", location: "Jakarta", source: "LinkedIn" },
      { company: "Sawit Digital", role: "Full-stack Developer", location: "Medan · Remote", source: "Glints" },
    ],
  },
};

/** Decorative product screenshot made of markup. Hidden from assistive tech. */
export function ProductPreview({ copy }: { copy: Dictionary["landing"]["preview"] }) {
  return (
    <div className="relative" aria-hidden>
      {/* Glow behind the window */}
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-accent/20 via-status-interview/10 to-status-applied/15 blur-2xl" />

      <div className="overflow-hidden rounded-2xl border border-line bg-page shadow-lift">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-line bg-surface-muted/70 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-status-rejected/70" />
          <span className="size-2.5 rounded-full bg-status-interview/80" />
          <span className="size-2.5 rounded-full bg-status-offer/80" />
          <span className="mx-auto rounded-md bg-surface px-3 py-0.5 text-[10px] text-ink-muted">{copy.label}</span>
        </div>

        {/* App header, as on the signed-in pages */}
        <div className="flex items-center gap-3 border-b border-line px-3 py-2 sm:px-4">
          <span className="flex items-center gap-1.5 text-[11px] text-ink-strong">
            <AtraTile className="size-4" />
            <AtraWordmark className="text-[10px]" />
          </span>
          <span className="flex items-center gap-0.5 text-[10px] text-ink-secondary">
            <span className="rounded-md px-1.5 py-0.5">Dashboard</span>
            <span className="rounded-md bg-accent-soft px-1.5 py-0.5 font-medium text-accent-ink">Board</span>
            <span className="rounded-md px-1.5 py-0.5">CV</span>
          </span>
          <span className="ml-auto rounded-md bg-accent px-2 py-0.5 text-[10px] font-medium text-on-ink">+</span>
        </div>

        <div className="space-y-2.5 p-3 sm:p-4">
          <div>
            <p className="text-sm font-semibold text-ink-strong">Board</p>
            <p className="text-[10px] text-ink-muted">{copy.subtitle}</p>
          </div>
          <p className="w-1/2 truncate rounded-lg border border-line bg-surface px-2 py-1 text-[10px] text-ink-muted">{copy.search}</p>

          {/* Board: fades out at the bottom, as if it scrolled on */}
          <div className="grid grid-cols-3 gap-2 [mask-image:linear-gradient(to_bottom,black_80%,transparent)] sm:grid-cols-5">
            {STATUSES.map((s, i) => (
              <div key={s} className={`h-56 rounded-xl border border-line/60 bg-surface-muted/80 p-1.5 ${i > 2 ? "hidden sm:block" : ""}`}>
                <div className="mb-1.5 flex items-center gap-1 px-0.5 text-[10px] font-semibold text-ink-strong">
                  <StatusIcon status={s} className="size-3.5 shrink-0 rounded" />
                  <span className="truncate">{STATUS_META[s].label}</span>
                  <span className="ml-auto hidden rounded-full bg-surface px-1.5 text-[9px] font-normal tabular-nums text-ink-muted xl:inline">{SAMPLE[s].count}</span>
                </div>
                <div className="space-y-1.5">
                  {SAMPLE[s].cards.map((c, j) => {
                    const source = detectJobSource(c.source);
                    return (
                      <div
                        key={c.company}
                        className={`rounded-lg border bg-surface p-1.5 shadow-soft ${
                          s === "INTERVIEW" && j === 0 ? "border-accent/50 ring-2 ring-accent/15" : "border-line"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <p className="min-w-0 text-[10px] font-medium leading-snug text-ink-strong">{c.company}</p>
                          {/* The board's 24px logo, shrunk to the preview's scale. */}
                          {source && (
                            <span className="-mr-0.5 -mt-0.5 shrink-0 [&>span]:size-4 [&>span]:rounded [&>span]:text-[8px] [&_img]:size-3 [&_svg]:size-2.5">
                              <SourceLogo source={source} />
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[9px] text-ink-secondary">{c.role}</p>
                        <p className="truncate text-[8px] text-ink-muted">{c.location}</p>
                      </div>
                    );
                  })}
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
