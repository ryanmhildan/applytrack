// Interview calendar: month grid, .ics files and "Add to Google Calendar" links.
// Pure (no database or framework imports) so it is unit-tested directly. Days and
// months are the user's own (see time-zone.ts); stored times are instants.
import { DEFAULT_TIME_ZONE, dayKey, zonedInstant } from "./time-zone";

const DAY_MS = 24 * 60 * 60 * 1000;

/** How long an interview is assumed to take when exported to a calendar. */
export const INTERVIEW_MINUTES = 60;

export type Month = { year: number; month: number }; // month: 1-12

/** "2026-11" from the URL, or the zone's current month when missing or malformed. */
export function parseMonth(value: string | undefined, now: Date, timeZone: string = DEFAULT_TIME_ZONE): Month {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? "");
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12) return { year, month };
  }
  const [year, month] = dayKey(now, timeZone).split("-").map(Number);
  return { year, month };
}

export const monthParam = ({ year, month }: Month) => `${year}-${String(month).padStart(2, "0")}`;

export function shiftMonth({ year, month }: Month, by: number): Month {
  const index = year * 12 + (month - 1) + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** The instants where the month and the next one start, in the zone. */
export function monthRange(m: Month, timeZone: string = DEFAULT_TIME_ZONE) {
  const next = shiftMonth(m, 1);
  return {
    start: zonedInstant(timeZone, m.year, m.month, 1),
    end: zonedInstant(timeZone, next.year, next.month, 1),
  };
}

export type GridDay = {
  /** "2026-11-20" */
  key: string;
  day: number;
  inMonth: boolean;
  /** Noon UTC that day: safe to format with any time zone for weekday or date labels. */
  date: Date;
};

/** Whole weeks (Monday first) covering the month: 5 or 6 rows of 7 days. */
export function monthGrid(m: Month): GridDay[][] {
  const first = Date.UTC(m.year, m.month - 1, 1, 12);
  const mondayOffset = (new Date(first).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(m.year, m.month, 0)).getUTCDate();
  const weeks = Math.ceil((mondayOffset + daysInMonth) / 7);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = new Date(first + (w * 7 + d - mondayOffset) * DAY_MS);
      return {
        key: date.toISOString().slice(0, 10),
        day: date.getUTCDate(),
        inMonth: date.getUTCMonth() === m.month - 1,
        date,
      };
    }),
  );
}

/** Groups items by their day in the zone, keeping the given order inside each day. */
export function byDay<T>(items: T[], when: (item: T) => Date, timeZone: string = DEFAULT_TIME_ZONE) {
  const days = new Map<string, T[]>();
  for (const item of items) {
    const key = dayKey(when(item), timeZone);
    days.set(key, [...(days.get(key) ?? []), item]);
  }
  return days;
}

export type CalendarInterview = {
  id: string;
  /** e.g. "Technical interview" */
  title: string;
  company: string;
  role: string;
  start: Date;
  /** Link back to the application in ApplyTrack. */
  url: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** UTC timestamp in iCalendar / Google Calendar form, "20261120T030000Z". */
export function utcStamp(date: Date) {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

const endOf = (start: Date) => new Date(start.getTime() + INTERVIEW_MINUTES * 60_000);

export const eventTitle = (i: CalendarInterview) => `${i.title} · ${i.company}`;
const eventDetails = (i: CalendarInterview) => `${i.role} @ ${i.company}\n${i.url}`;

/** Prefilled "create event" page in Google Calendar. */
export function googleCalendarUrl(i: CalendarInterview, timeZone: string = DEFAULT_TIME_ZONE) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: eventTitle(i),
    dates: `${utcStamp(i.start)}/${utcStamp(endOf(i.start))}`,
    details: eventDetails(i),
    ctz: timeZone,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Escapes a TEXT value (RFC 5545 §3.3.11). */
const icsText = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Folds a content line at 75 octets (RFC 5545 §3.1), without splitting a UTF-8 character. */
function fold(line: string) {
  const bytes = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const length = bytes.encode(char).length;
    // Continuation lines start with a space, which counts toward their 75.
    if (size + length > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += length;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

/** An iCalendar file with one event per interview, importable into any calendar app. */
export function buildIcs(interviews: CalendarInterview[], now: Date) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ApplyTrack//Interviews//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const i of interviews) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${i.id}@applytrack`,
      `DTSTAMP:${utcStamp(now)}`,
      `DTSTART:${utcStamp(i.start)}`,
      `DTEND:${utcStamp(endOf(i.start))}`,
      `SUMMARY:${icsText(eventTitle(i))}`,
      `DESCRIPTION:${icsText(eventDetails(i))}`,
      `URL:${i.url}`,
      // A reminder one hour before, like most calendar apps would suggest.
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsText(eventTitle(i))}`,
      "TRIGGER:-PT1H",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
