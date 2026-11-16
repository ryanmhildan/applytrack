import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { STATUSES, STATUS_META, computeStats, needsFollowUp } from "@/lib/domain";
import { getI18n } from "@/i18n/server";
import { StatusIcon } from "@/components/status-icon";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.dashboard };
}

export default async function DashboardPage() {
  const [user, { t, intl }] = await Promise.all([requireUser(), getI18n()]);
  const now = new Date();
  const dateFmt = new Intl.DateTimeFormat(intl, { day: "numeric", month: "short" });
  const dateTimeFmt = new Intl.DateTimeFormat(intl, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  const [apps, interviews] = await Promise.all([
    db.application.findMany({
      where: { userId: user.id },
      select: { id: true, company: true, role: true, status: true, appliedAt: true, updatedAt: true },
    }),
    db.activity.findMany({
      where: { type: "INTERVIEW", scheduledAt: { gte: now }, application: { userId: user.id } },
      orderBy: { scheduledAt: "asc" },
      take: 5,
      include: { application: { select: { id: true, company: true, role: true } } },
    }),
  ]);

  const stats = computeStats(apps, now);
  const followUps = apps.filter((a) => needsFollowUp(a, now, user.followUpDays));
  const maxWeek = Math.max(1, ...stats.weekly.map((w) => w.count));

  if (apps.length === 0) {
    return (
      <div className="card mx-auto mt-6 max-w-lg p-10 text-center">
        <h1 className="text-xl font-semibold">{t.dashboard.emptyTitle(user.name)}</h1>
        <p className="mt-2 text-ink-secondary">{t.dashboard.emptyBody}</p>
        <Link href="/applications/new" className="btn-primary mt-6">{t.dashboard.emptyCta}</Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="page-title">{t.dashboard.greeting(user.name)}</h1>
        <p className="page-subtitle">{t.dashboard.subtitle}</p>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t.dashboard.kpiTotal} value={stats.total} hint={t.dashboard.kpiTotalHint(stats.submitted)} />
        <Kpi label={t.dashboard.kpiResponse} value={`${stats.responseRate}%`} hint={t.dashboard.kpiResponseHint} />
        <Kpi label={t.dashboard.kpiInterview} value={`${stats.interviewRate}%`} hint={t.dashboard.kpiInterviewHint} />
        <Kpi label={t.dashboard.kpiOffer} value={stats.byStatus.OFFER} hint={t.dashboard.kpiOfferHint(stats.offerRate)} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5 sm:p-6">
          <h2 className="section-title">{t.dashboard.weekly}</h2>
          <div className="mt-6 flex gap-1.5 sm:gap-3">
            {stats.weekly.map((w) => (
              <div key={w.weekStart.toISOString()} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-36 w-full flex-col justify-end gap-1">
                  <span className="text-center text-xs tabular-nums text-ink-muted">{w.count || ""}</span>
                  <div
                    className={`w-full rounded-t-lg transition-colors duration-200 ${w.count ? "bg-chart hover:bg-accent" : "bg-line"}`}
                    style={{ height: w.count ? `${(w.count / maxWeek) * 85}%` : 2 }}
                  />
                </div>
                <span className="text-center text-[11px] leading-tight text-ink-muted">
                  {dateFmt.formatToParts(w.weekStart).map((p) =>
                    p.type === "literal" ? " " : <span key={p.type} className="block sm:inline">{p.value}</span>,
                  )}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="section-title">{t.dashboard.pipeline}</h2>
          <ul className="mt-4 space-y-3">
            {STATUSES.map((s) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <StatusIcon status={s} className="size-6 rounded-lg" />
                <span className="w-20">{STATUS_META[s].label}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={`h-full rounded-full ${STATUS_META[s].dot}`}
                    style={{ width: `${(stats.byStatus[s] / stats.total) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right tabular-nums">{stats.byStatus[s]}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="section-title">{t.dashboard.upcoming}</h2>
          {interviews.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">{t.dashboard.noInterviews}</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {interviews.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <Link href={`/applications/${i.application.id}`} className="hover:underline">
                    <span className="font-medium">{i.application.company}</span>
                    <span className="text-ink-muted"> · {i.message}</span>
                  </Link>
                  <span className="shrink-0 text-ink-muted">{dateTimeFmt.format(i.scheduledAt!)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="section-title">{t.dashboard.followUp}</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            {t.dashboard.followUpHint(user.followUpDays)}{" "}
            <Link href="/settings" className="underline underline-offset-2 hover:text-ink-secondary">{t.dashboard.followUpChange}</Link>
          </p>
          {followUps.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">{t.dashboard.allFresh}</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {followUps.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <Link href={`/applications/${a.id}`} className="hover:underline">
                    <span className="font-medium">{a.company}</span>
                    <span className="text-ink-muted"> · {a.role}</span>
                  </Link>
                  <span className="shrink-0 text-ink-muted">
                    {t.common.days(Math.floor((now.getTime() - a.updatedAt.getTime()) / 86_400_000))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: React.ReactNode; hint: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-ink-strong">{value}</p>
      <p className="mt-1 text-xs text-ink-muted">{hint}</p>
    </div>
  );
}
