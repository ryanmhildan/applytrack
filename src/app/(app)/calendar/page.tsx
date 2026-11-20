import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { getI18n } from "@/i18n/server";
import { interviewsBetween, type ScheduledInterview } from "@/lib/interviews";
import { byDay, googleCalendarUrl, monthGrid, monthParam, monthRange, parseMonth, shiftMonth } from "@/lib/calendar";
import { dayKey, zoneLabel, zoneOf } from "@/lib/time-zone";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.calendar };
}

/** Interviews shown inside one day cell before it says "+n more". */
const PER_CELL = 2;

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const [user, { t, intl }, params] = await Promise.all([requireUser(), getI18n(), searchParams]);
  const now = new Date();
  const timeZone = zoneOf(user.timeZone);
  const month = parseMonth(typeof params.month === "string" ? params.month : undefined, now, timeZone);
  const { start, end } = monthRange(month, timeZone);
  const interviews = await interviewsBetween(user.id, start, end);

  const days = byDay(interviews, (i) => i.start, timeZone);
  const weeks = monthGrid(month);
  const today = dayKey(now, timeZone);
  const thisMonth = monthParam(parseMonth(undefined, now, timeZone));

  // Grid dates are noon UTC, so format them in UTC; interview times in the user's zone.
  const monthTitle = new Intl.DateTimeFormat(intl, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(month.year, month.month - 1, 15)));
  const weekday = new Intl.DateTimeFormat(intl, { weekday: "short", timeZone: "UTC" });
  const weekdayLong = new Intl.DateTimeFormat(intl, { weekday: "long", timeZone });
  const dayNumber = new Intl.DateTimeFormat(intl, { day: "numeric", timeZone });
  const shortMonth = new Intl.DateTimeFormat(intl, { month: "short", timeZone });
  const time = new Intl.DateTimeFormat(intl, { hour: "2-digit", minute: "2-digit", timeZone });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">{t.calendar.title}</h1>
          <p className="page-subtitle">
            {t.calendar.subtitle(zoneLabel(timeZone, intl, now))}{" "}
            <Link href="/settings#time-zone" className="underline underline-offset-2 hover:text-ink-strong">{t.calendar.changeZone}</Link>
          </p>
        </div>
        <a href="/calendar/export" download className="btn-ghost" title={t.calendar.exportAllHint}>
          <DownloadIcon /> {t.calendar.exportAll}
        </a>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Month grid */}
        <section className="card overflow-hidden" aria-labelledby="calendar-month">
          <div className="flex items-center justify-between gap-3 border-b border-line/70 px-4 py-3 sm:px-5">
            <h2 id="calendar-month" className="text-lg font-semibold capitalize tracking-tight text-ink-strong">{monthTitle}</h2>
            <div className="flex items-center gap-1">
              {monthParam(month) !== thisMonth && (
                <Link href="/calendar" className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-secondary transition hover:bg-surface-muted hover:text-ink-strong">
                  {t.calendar.today}
                </Link>
              )}
              <MonthLink href={`/calendar?month=${monthParam(shiftMonth(month, -1))}`} label={t.calendar.previous} d="m15 6-6 6 6 6" />
              <MonthLink href={`/calendar?month=${monthParam(shiftMonth(month, 1))}`} label={t.calendar.next} d="m9 6 6 6-6 6" />
            </div>
          </div>

          <table className="w-full table-fixed border-collapse text-sm">
            <thead>
              <tr>
                {weeks[0].map((d) => (
                  <th key={d.key} scope="col" className="py-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
                    {weekday.format(d.date)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week) => (
                <tr key={week[0].key}>
                  {week.map((d) => {
                    const items = days.get(d.key) ?? [];
                    const isToday = d.key === today;
                    return (
                      <td
                        key={d.key}
                        className={`h-14 border-t border-line/60 p-1 align-top sm:h-24 sm:p-1.5 [&:not(:first-child)]:border-l ${
                          d.inMonth ? "" : "bg-surface-muted/40"
                        }`}
                      >
                        <span
                          className={`ml-auto flex size-6 items-center justify-center rounded-full text-xs tabular-nums sm:ml-0 ${
                            isToday ? "bg-accent font-semibold text-white" : d.inMonth ? "text-ink-secondary" : "text-ink-faint"
                          }`}
                          aria-current={isToday ? "date" : undefined}
                        >
                          {d.day}
                        </span>
                        {items.length > 0 && (
                          <>
                            {/* Phones: a dot per day, the details are in the agenda below. */}
                            <span className="mt-1 flex justify-center gap-0.5 sm:hidden" aria-hidden>
                              {items.slice(0, 3).map((i) => (
                                <span key={i.id} className={`size-1.5 rounded-full ${i.start < now ? "bg-ink-faint" : "bg-status-interview"}`} />
                              ))}
                            </span>
                            <ul className="mt-1 hidden space-y-1 sm:block">
                              {items.slice(0, PER_CELL).map((i) => (
                                <li key={i.id}>
                                  <Link
                                    href={`/applications/${i.applicationId}`}
                                    title={`${time.format(i.start)} · ${i.company} — ${i.title}`}
                                    className={`block truncate rounded-md px-1.5 py-0.5 text-xs transition hover:brightness-95 ${
                                      i.start < now ? "bg-surface-muted text-ink-muted" : "bg-status-interview-soft text-status-interview-ink"
                                    }`}
                                  >
                                    <span className="font-semibold tabular-nums">{time.format(i.start)}</span> {i.company}
                                  </Link>
                                </li>
                              ))}
                              {items.length > PER_CELL && <li className="px-1.5 text-xs text-ink-muted">{t.calendar.more(items.length - PER_CELL)}</li>}
                            </ul>
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Agenda */}
        <section className="card p-5" aria-labelledby="calendar-agenda">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="calendar-agenda" className="section-title">{t.calendar.agenda}</h2>
            <span className="text-xs text-ink-muted">{t.calendar.count(interviews.length)}</span>
          </div>
          {interviews.length === 0 ? (
            <div className="mt-6 text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-status-interview-soft text-status-interview-ink">
                <CalendarIcon />
              </span>
              <p className="mt-3 text-sm font-medium text-ink-strong">{t.calendar.empty}</p>
              <p className="mt-1 text-sm text-ink-muted">{t.calendar.emptyHint}</p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {interviews.map((i) => (
                <AgendaItem
                  key={i.id}
                  interview={i}
                  past={i.start < now}
                  labels={{ day: dayNumber.format(i.start), month: shortMonth.format(i.start), when: `${weekdayLong.format(i.start)}, ${time.format(i.start)}` }}
                  t={t.calendar}
                  timeZone={timeZone}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function AgendaItem({
  interview: i,
  past,
  labels,
  t,
  timeZone,
}: {
  interview: ScheduledInterview;
  past: boolean;
  labels: { day: string; month: string; when: string };
  t: Awaited<ReturnType<typeof getI18n>>["t"]["calendar"];
  timeZone: string;
}) {
  return (
    <li className={`rounded-xl border border-line/70 p-3 ${past ? "opacity-70" : ""}`}>
      <Link href={`/applications/${i.applicationId}`} className="group flex items-start gap-3">
        <span
          className={`flex size-11 shrink-0 flex-col items-center justify-center rounded-xl ${
            past ? "bg-surface-muted text-ink-muted" : "bg-status-interview-soft text-status-interview-ink"
          }`}
        >
          <span className="text-[10px] font-semibold uppercase leading-none">{labels.month}</span>
          <span className="text-base font-bold leading-tight tabular-nums">{labels.day}</span>
        </span>
        <span className="min-w-0 flex-1 text-sm">
          <span className="block truncate font-medium text-ink-strong group-hover:text-accent-ink">{i.company}</span>
          <span className="block truncate text-ink-secondary">{i.title}</span>
          <span className="block text-xs capitalize text-ink-muted">{labels.when}</span>
        </span>
        {past && <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-xs text-ink-muted">{t.past}</span>}
      </Link>
      {!past && (
        <div className="mt-3 flex gap-2 border-t border-line/60 pt-3">
          <a
            href={googleCalendarUrl(i, timeZone)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.googleLabel(i.company)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-ink-secondary ring-1 ring-line transition hover:bg-surface-muted hover:text-ink-strong"
          >
            <CalendarIcon className="size-3.5" /> {t.google}
          </a>
          <a
            href={`/calendar/export?id=${i.id}`}
            download
            aria-label={t.icsLabel(i.company)}
            className="flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-ink-secondary ring-1 ring-line transition hover:bg-surface-muted hover:text-ink-strong"
          >
            <DownloadIcon className="size-3.5" /> {t.ics}
          </a>
        </div>
      )}
    </li>
  );
}

function MonthLink({ href, label, d }: { href: string; label: string; d: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="flex size-9 items-center justify-center rounded-lg text-ink-secondary transition hover:bg-surface-muted hover:text-ink-strong"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
        <path d={d} />
      </svg>
    </Link>
  );
}

function CalendarIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    </svg>
  );
}

function DownloadIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}
