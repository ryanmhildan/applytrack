import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { STATUSES, STATUS_META, computeStats, needsFollowUp, type Status } from "@/lib/domain";
import { getI18n } from "@/i18n/server";
import { StatusIcon } from "@/components/status-icon";
import { CountUp } from "@/components/count-up";
import { HeroLines } from "@/components/hero-lines";
import { SourceInsights } from "@/components/source-insights";
import { sourceHighlight, sourceInsights } from "@/lib/source-insights";
import { zoneOf } from "@/lib/time-zone";
import { buildHeatmap, heatmapSince } from "@/lib/activity-heatmap";
import { ActivityHeatmap } from "@/components/activity-heatmap";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.dashboard };
}

/** Delay for the n-th element of a staggered entrance. */
const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

// Literal class names so Tailwind generates them.
const STROKE: Record<Status, string> = {
  WISHLIST: "stroke-status-wishlist",
  APPLIED: "stroke-status-applied",
  INTERVIEW: "stroke-status-interview",
  OFFER: "stroke-status-offer",
  REJECTED: "stroke-status-rejected",
};

const ICONS = {
  stack: <path d="M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5" />,
  reply: <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.9-.9L3 21l1.9-4.9A8.4 8.4 0 1 1 21 11.5z" />,
  trophy: <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  pie: <path d="M21 12A9 9 0 1 1 12 3v9zM15 3.3A9 9 0 0 1 20.7 9H15z" />,
  calendar: <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />,
  bell: <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />,
  plus: <path d="M12 5v14M5 12h14" />,
  board: <path d="M4 4h5v16H4zM10.5 4h5v10h-5zM17 4h3v7h-3z" />,
} as const;

function Icon({ name, className = "size-4" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {ICONS[name]}
    </svg>
  );
}

export default async function DashboardPage() {
  const [user, { t, intl }] = await Promise.all([requireUser(), getI18n()]);
  const now = new Date();
  const timeZone = zoneOf(user.timeZone);
  const todayFmt = new Intl.DateTimeFormat(intl, { weekday: "long", day: "numeric", month: "long", timeZone });
  const dateFmt = new Intl.DateTimeFormat(intl, { day: "numeric", month: "short" });
  const monthFmt = new Intl.DateTimeFormat(intl, { month: "short", timeZone });
  const dayFmt = new Intl.DateTimeFormat(intl, { day: "numeric", timeZone });
  const timeFmt = new Intl.DateTimeFormat(intl, { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone });

  const [apps, interviews, recent] = await Promise.all([
    db.application.findMany({
      where: { userId: user.id },
      select: { id: true, company: true, role: true, status: true, appliedAt: true, updatedAt: true, source: true, jobUrl: true },
    }),
    db.activity.findMany({
      where: { type: "INTERVIEW", scheduledAt: { gte: now }, application: { userId: user.id } },
      orderBy: { scheduledAt: "asc" },
      take: 5,
      include: { application: { select: { id: true, company: true, role: true } } },
    }),
    // Every activity of the last few months, for the heatmap: one small row each.
    db.activity.findMany({
      where: { createdAt: { gte: heatmapSince(now) }, application: { userId: user.id } },
      select: { createdAt: true },
    }),
  ]);

  if (apps.length === 0) {
    return (
      <div className="animate-reveal mx-auto mt-6 max-w-lg">
        <div className="card relative overflow-hidden p-10 text-center">
          <div aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-linear-to-r from-accent to-accent-2" />
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-accent to-accent-2 text-white shadow-glow">
            <Icon name="stack" className="size-7" />
          </span>
          <h1 className="mt-5 text-xl font-semibold text-ink-strong">{t.dashboard.emptyTitle(user.name)}</h1>
          <p className="mt-2 text-ink-secondary">{t.dashboard.emptyBody}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/applications/new?from=/dashboard" className="btn-primary">{t.dashboard.emptyCta}</Link>
            <Link href="/applications/import" className="btn-ghost">{t.dashboard.emptyImport}</Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = computeStats(apps, now);
  const followUps = apps.filter((a) => needsFollowUp(a, now, user.followUpDays));
  const maxWeek = Math.max(1, ...stats.weekly.map((w) => w.count));
  const thisWeek = stats.weekly.at(-1)?.count ?? 0;
  const sourceRows = sourceInsights(apps);

  const heatmap = buildHeatmap(recent.map((a) => a.createdAt), now, timeZone);

  const kpis = [
    { label: t.dashboard.kpiTotal, value: stats.total, hint: t.dashboard.kpiTotalHint(stats.submitted), icon: "stack", tone: "from-accent to-accent-2" },
    { label: t.dashboard.kpiResponse, value: stats.responseRate, suffix: "%", rate: true, hint: t.dashboard.kpiResponseHint, icon: "reply", tone: "from-status-applied to-accent-3" },
    { label: t.dashboard.kpiInterview, value: stats.interviewRate, suffix: "%", rate: true, hint: t.dashboard.kpiInterviewHint, icon: "chat", tone: "from-status-interview to-status-rejected" },
    { label: t.dashboard.kpiOffer, value: stats.byStatus.OFFER, hint: t.dashboard.kpiOfferHint(stats.offerRate), icon: "trophy", tone: "from-status-offer to-accent-3" },
  ] as const;

  // Donut: each status is an arc on a circle with circumference 100.
  // A small gap separates neighbouring arcs.
  const shares = STATUSES.filter((s) => stats.byStatus[s] > 0).map((s) => ({ status: s, share: (stats.byStatus[s] / stats.total) * 100 }));
  const arcs = shares.map((a, i) => ({
    status: a.status,
    length: Math.max(a.share - 0.8, 0.4),
    offset: shares.slice(0, i).reduce((sum, b) => sum + b.share, 0),
  }));

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="hero-surface relative overflow-hidden rounded-3xl p-6 text-white shadow-glow ring-1 ring-white/10 sm:p-8">
        <HeroLines />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10">
          <div className="animate-reveal max-w-xl">
            <p className="text-sm font-medium text-white/75">{todayFmt.format(now)}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{t.dashboard.greeting(user.name)}</h1>
            <p className="mt-2 text-white/85">{t.dashboard.heroSummary(interviews.length, followUps.length)}</p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link href="/applications/new?from=/dashboard" className="btn bg-white text-hero-ink shadow-soft hover:-translate-y-0.5 hover:bg-white/95">
                <Icon name="plus" /> {t.dashboard.ctaAdd}
              </Link>
              <Link href="/board" className="btn bg-white/15 text-white ring-1 ring-white/30 backdrop-blur hover:-translate-y-0.5 hover:bg-white/25">
                <Icon name="board" /> {t.dashboard.ctaBoard}
              </Link>
            </div>
          </div>
          <ActivityHeatmap
            heatmap={heatmap}
            className="animate-reveal sm:max-w-md lg:max-w-none"
            style={delay(150)}
            stats={[
              { label: t.dashboard.thisWeek, value: <CountUp value={thisWeek} delay={300} /> },
              { label: STATUS_META.INTERVIEW.label, value: <CountUp value={stats.byStatus.INTERVIEW} delay={350} /> },
              { label: t.dashboard.activity.label, value: <CountUp value={heatmap.total} delay={400} /> },
            ]}
          />
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k, i) => {
          const start = 120 + i * 70;
          return (
            <div key={k.label} className="animate-reveal" style={delay(start)}>
              <div className="card group relative h-full overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div aria-hidden className={`absolute -right-10 -top-10 size-28 rounded-full bg-linear-to-br ${k.tone} opacity-15 blur-2xl transition duration-300 group-hover:opacity-35`} />
                <div className="relative flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-ink-secondary">{k.label}</p>
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br ${k.tone} text-white shadow-soft transition duration-300 group-hover:scale-110 group-hover:rotate-6`}>
                    <Icon name={k.icon} className="size-[18px]" />
                  </span>
                </div>
                <p className="relative mt-2 text-3xl font-semibold tabular-nums tracking-tight text-ink-strong">
                  <CountUp value={k.value} suffix={"suffix" in k ? k.suffix : ""} delay={start + 150} />
                </p>
                {"rate" in k && (
                  <div className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div className={`animate-grow-x h-full origin-left rounded-full bg-linear-to-r ${k.tone}`} style={{ width: `${k.value}%`, ...delay(start + 200) }} />
                  </div>
                )}
                <p className="relative mt-2 text-xs text-ink-muted">{k.hint}</p>
              </div>
            </div>
          );
        })}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Weekly chart */}
        <section className="animate-reveal card p-5 sm:p-6" style={delay(400)}>
          <SectionHeader icon="chart" title={t.dashboard.weekly} tone="from-accent to-accent-2" />
          <div className="mt-6 flex gap-1.5 sm:gap-3">
            {stats.weekly.map((w, i) => {
              const current = i === stats.weekly.length - 1;
              return (
                <div key={w.weekStart.toISOString()} className="group flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-40 w-full flex-col justify-end gap-1">
                    <span className="animate-reveal text-center text-xs font-medium tabular-nums text-ink-muted group-hover:text-ink-strong" style={delay(600 + i * 60)}>
                      {w.count || ""}
                    </span>
                    <div className="w-full" style={{ height: w.count ? `${(w.count / maxWeek) * 85}%` : 3 }}>
                      <div
                        className={`animate-grow-y h-full w-full origin-bottom rounded-t-lg transition duration-300 ${
                          w.count
                            ? `bg-linear-to-t from-accent to-accent-2 group-hover:brightness-110 ${current ? "shadow-glow" : "opacity-75 group-hover:opacity-100"}`
                            : "bg-line"
                        }`}
                        style={delay(500 + i * 60)}
                      />
                    </div>
                  </div>
                  <span className={`text-center text-[11px] leading-tight ${current ? "font-semibold text-accent-ink" : "text-ink-muted"}`}>
                    {dateFmt.formatToParts(w.weekStart).map((p) =>
                      p.type === "literal" ? " " : <span key={p.type} className="block sm:inline">{p.value}</span>,
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pipeline */}
        <section className="animate-reveal card p-5 sm:p-6" style={delay(470)}>
          <SectionHeader icon="pie" title={t.dashboard.pipeline} tone="from-status-wishlist to-status-applied" />
          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
            <div className="relative size-36 shrink-0">
              <svg viewBox="0 0 42 42" className="size-full -rotate-90" aria-hidden>
                <circle cx="21" cy="21" r="15.9155" fill="none" strokeWidth="5" className="stroke-surface-muted" />
                {arcs.map((a, i) => (
                  <circle
                    key={a.status}
                    cx="21"
                    cy="21"
                    r="15.9155"
                    fill="none"
                    strokeWidth="5"
                    className={`animate-draw ${STROKE[a.status]}`}
                    style={{ strokeDasharray: `${a.length} ${100 - a.length}`, strokeDashoffset: -a.offset, ...delay(600 + i * 90) }}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-semibold tabular-nums text-ink-strong"><CountUp value={stats.total} delay={600} /></span>
                <span className="text-xs text-ink-muted">{t.dashboard.pipelineTotal}</span>
              </div>
            </div>
            <ul className="w-full space-y-2.5">
              {STATUSES.map((s, i) => {
                const share = (stats.byStatus[s] / stats.total) * 100;
                return (
                  <li key={s} className="animate-reveal flex items-center gap-3 text-sm" style={delay(600 + i * 60)}>
                    <StatusIcon status={s} className="size-6 rounded-lg" />
                    <span className="w-20 shrink-0">{STATUS_META[s].label}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                      <div className={`animate-grow-x h-full origin-left rounded-full ${STATUS_META[s].dot}`} style={{ width: `${share}%`, ...delay(700 + i * 60) }} />
                    </div>
                    <span className="w-6 text-right font-medium tabular-nums text-ink-strong">{stats.byStatus[s]}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>

      <SourceInsights
        rows={user.plan === "FREE" ? [] : sourceRows}
        highlight={sourceHighlight(sourceRows)}
        plan={user.plan}
        copy={t.dashboard.sources}
        style={delay(520)}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upcoming interviews */}
        <section className="animate-reveal card p-5 sm:p-6" style={delay(540)}>
          <div className="flex items-center justify-between gap-3">
            <SectionHeader icon="calendar" title={t.dashboard.upcoming} tone="from-status-interview to-status-rejected" />
            <Link href="/calendar" className="group inline-flex items-center gap-1 text-sm font-medium text-accent-ink hover:underline">
              {t.dashboard.viewCalendar} <Arrow />
            </Link>
          </div>
          {interviews.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">{t.dashboard.noInterviews}</p>
          ) : (
            <ul className="mt-4 space-y-1">
              {interviews.map((i, n) => (
                <li key={i.id} className="animate-reveal" style={delay(700 + n * 60)}>
                  <Link
                    href={`/applications/${i.application.id}`}
                    className="group flex items-center gap-3.5 rounded-xl p-2 transition duration-200 hover:bg-surface-muted"
                  >
                    <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-status-interview-soft text-status-interview-ink">
                      <span className="text-[10px] font-semibold uppercase leading-none">{monthFmt.format(i.scheduledAt!)}</span>
                      <span className="text-base font-bold leading-tight tabular-nums">{dayFmt.format(i.scheduledAt!)}</span>
                    </span>
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block truncate font-medium text-ink-strong">{i.application.company}</span>
                      <span className="block truncate text-ink-muted">{i.message}</span>
                    </span>
                    <span className="shrink-0 text-xs text-ink-muted">{timeFmt.format(i.scheduledAt!)}</span>
                    <Arrow />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Follow-ups */}
        <section className="animate-reveal card p-5 sm:p-6" style={delay(610)}>
          <SectionHeader icon="bell" title={t.dashboard.followUp} tone="from-status-applied to-accent" />
          <p className="mt-2 text-xs text-ink-muted">
            {t.dashboard.followUpHint(user.followUpDays)}{" "}
            <Link href="/settings" className="underline underline-offset-2 hover:text-ink-secondary">{t.dashboard.followUpChange}</Link>
          </p>
          {followUps.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">{t.dashboard.allFresh}</p>
          ) : (
            <ul className="mt-3 space-y-1">
              {followUps.map((a, n) => (
                <li key={a.id} className="animate-reveal" style={delay(760 + n * 60)}>
                  <Link href={`/applications/${a.id}`} className="group flex items-center gap-3.5 rounded-xl p-2 transition duration-200 hover:bg-surface-muted">
                    <StatusIcon status={a.status} className="size-9 rounded-xl" />
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block truncate font-medium text-ink-strong">{a.company}</span>
                      <span className="block truncate text-ink-muted">{a.role}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-status-rejected-soft px-2.5 py-1 text-xs font-medium tabular-nums text-status-rejected-ink">
                      {t.common.days(Math.floor((now.getTime() - a.updatedAt.getTime()) / 86_400_000))}
                    </span>
                    <Arrow />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function SectionHeader({ icon, title, tone }: { icon: keyof typeof ICONS; title: string; tone: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={`flex size-8 items-center justify-center rounded-lg bg-linear-to-br ${tone} text-white shadow-soft`}>
        <Icon name={icon} />
      </span>
      <h2 className="section-title">{title}</h2>
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4 shrink-0 text-ink-faint transition duration-200 group-hover:translate-x-0.5 group-hover:text-accent">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
