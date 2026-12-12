"use client";

import { useMemo, useRef, useState } from "react";
import type { HeatLevel, Heatmap } from "@/lib/activity-heatmap";
import { useI18n } from "@/i18n/client";

/** Kunyit ramp on the cobalt hero, levels 1–4, ending at the logo star color. Level 0 is a faint white square. */
const RAMP: Record<HeatLevel, string> = {
  0: "rgb(255 255 255 / 0.12)",
  1: "oklch(48% 0.07 78)",
  2: "oklch(62% 0.11 80)",
  3: "oklch(75% 0.14 82)",
  4: "#ffc21a",
};

/** A month label needs this many weeks of room, or it would run into the next one. */
const MIN_LABEL_WEEKS = 3;
const CELL = "size-[11px] rounded-[3px] sm:size-3 lg:size-3.5";
const GAP = "gap-[3px]";

type Hovered = { text: string; x: number; y: number };

/**
 * The dashboard hero's glass panel: a row of headline numbers, then the last few
 * months of job-search activity as a small contribution calendar (one square per
 * day, brighter the busier the day).
 */
export function ActivityHeatmap({
  heatmap,
  stats,
  className = "",
  style,
}: {
  heatmap: Heatmap;
  /** Numbers shown in a row above the grid. */
  stats: { label: string; value: React.ReactNode }[];
  className?: string;
  style?: React.CSSProperties;
}) {
  const { t, intl } = useI18n();
  const copy = t.dashboard.activity;
  const panel = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<Hovered>();

  const dateFmt = useMemo(() => new Intl.DateTimeFormat(intl, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }), [intl]);
  const months = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(intl, { month: "short", timeZone: "UTC" });
    const monthOf = (w: number) => heatmap.weeks[w][0].date.slice(0, 7);
    const labels: (string | null)[] = heatmap.weeks.map(() => null);
    let start = 0;
    for (let i = 1; i <= heatmap.weeks.length; i++) {
      if (i < heatmap.weeks.length && monthOf(i) === monthOf(start)) continue;
      if (i - start >= MIN_LABEL_WEEKS) labels[start] = fmt.format(new Date(`${heatmap.weeks[start][0].date}T00:00:00Z`));
      start = i;
    }
    return labels;
  }, [heatmap.weeks, intl]);

  const show = (count: number, date: string) => (event: React.PointerEvent<HTMLElement>) => {
    const box = panel.current?.getBoundingClientRect();
    const cell = event.currentTarget.getBoundingClientRect();
    if (!box) return;
    setHovered({
      text: copy.day(count, dateFmt.format(new Date(`${date}T00:00:00Z`))),
      x: cell.left - box.left + cell.width / 2,
      y: cell.top - box.top,
    });
  };

  const summary = copy.summary(heatmap.activeDays, heatmap.longestStreak);

  return (
    <div ref={panel} style={style} className={`relative rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur sm:p-5 lg:flex lg:items-center lg:gap-5 ${className}`}>
      {/* The headline numbers: a row on phones and tablets, a column beside the grid on desktop. */}
      <dl className="grid grid-cols-3 divide-x divide-white/15 lg:shrink-0 lg:grid-cols-1 lg:divide-x-0 lg:divide-y">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col justify-between gap-1 px-3 first:pl-0 last:pr-0 lg:px-0 lg:py-2.5 lg:pr-2 lg:first:pt-0 lg:last:pb-0">
            <dt className="text-[11px] font-medium uppercase leading-snug tracking-wider text-white/65">{stat.label}</dt>
            <dd className="text-2xl font-semibold tabular-nums leading-none">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div aria-hidden className="my-4 h-px bg-white/15 lg:my-0 lg:h-auto lg:w-px lg:self-stretch" />

      <div className="min-w-0 lg:flex-1">
        {/* Reversed row with auto margins: centred when it fits, and on a narrow
            screen the oldest weeks are cut off on the left so today stays in view. */}
        <div className="flex flex-row-reverse overflow-hidden">
          <div role="img" aria-label={`${copy.title}: ${copy.total(heatmap.total)}. ${summary}`} className="mx-auto shrink-0">
            <div aria-hidden className={`mb-1 flex ${GAP}`}>
              {months.map((month, i) => (
                <span key={i} className="relative h-2.5 w-[11px] shrink-0 sm:w-3 lg:w-3.5">
                  {month && <span className="absolute left-0 top-0 text-[10px] leading-none text-white/55">{month}</span>}
                </span>
              ))}
            </div>
            <div aria-hidden className={`flex ${GAP}`} onPointerLeave={() => setHovered(undefined)}>
              {heatmap.weeks.map((week, w) => (
                <div key={week[0].date} className={`flex flex-col ${GAP}`}>
                  {week.map((day) =>
                    day.future ? (
                      <span key={day.date} className={CELL} />
                    ) : (
                      <span
                        key={day.date}
                        onPointerEnter={show(day.count, day.date)}
                        onPointerDown={show(day.count, day.date)}
                        className={`${CELL} animate-heat-pop transition-transform hover:scale-125`}
                        style={{ backgroundColor: RAMP[day.level], animationDelay: `${350 + w * 20}ms` }}
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
  
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-white/65">
          <span>{summary}</span>
          <span aria-hidden className="ml-auto flex items-center gap-1">
            {copy.less}
            {([0, 1, 2, 3, 4] as const).map((level) => (
              <span key={level} className="size-2 rounded-[2px]" style={{ backgroundColor: RAMP[level] }} />
            ))}
            {copy.more}
          </span>
        </div>
      </div>

      {/* Positioned against the panel; the clamp keeps it off the panel's edges. */}
      {hovered && (
        <div
          className="pointer-events-none absolute z-20 whitespace-nowrap rounded-lg bg-white px-2 py-1 text-[11px] font-medium text-hero-ink shadow-lift"
          style={{
            left: `clamp(5.5rem, ${hovered.x}px, calc(100% - 5.5rem))`,
            top: hovered.y,
            transform: "translate(-50%, calc(-100% - 6px))",
          }}
        >
          {hovered.text}
        </div>
      )}
    </div>
  );
}
