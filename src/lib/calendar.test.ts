import { describe, expect, it } from "vitest";
import { buildIcs, byDay, googleCalendarUrl, monthGrid, monthRange, parseMonth, shiftMonth, utcStamp, type CalendarInterview } from "./calendar";
import { dayKey } from "./time-zone";

const interview: CalendarInterview = {
  id: "act1",
  title: "Technical interview",
  company: "Kantorku, Inc.",
  role: "Backend Engineer",
  start: new Date("2026-11-20T03:00:00Z"), // 10:00 WIB
  url: "https://applytrack.example.com/applications/app1",
};

describe("months", () => {
  const now = new Date("2026-11-30T18:00:00Z"); // already 1 December in Jakarta

  it("uses the Jakarta day and month", () => {
    expect(dayKey(now)).toBe("2026-12-01");
    expect(parseMonth(undefined, now)).toEqual({ year: 2026, month: 12 });
  });
  it("accepts a month from the URL and ignores bad ones", () => {
    expect(parseMonth("2027-02", now)).toEqual({ year: 2027, month: 2 });
    expect(parseMonth("2027-13", now)).toEqual({ year: 2026, month: 12 });
    expect(parseMonth("x", now)).toEqual({ year: 2026, month: 12 });
  });
  it("moves across years", () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });
  it("follows the user's zone", () => {
    expect(parseMonth(undefined, new Date("2026-11-30T16:30:00Z"), "Asia/Makassar")).toEqual({ year: 2026, month: 12 });
    expect(parseMonth(undefined, new Date("2026-11-30T16:30:00Z"), "Asia/Jakarta")).toEqual({ year: 2026, month: 11 });
    expect(monthRange({ year: 2026, month: 11 }, "Asia/Jayapura").start.toISOString()).toBe("2026-10-31T15:00:00.000Z");
    expect(monthRange({ year: 2026, month: 11 }, "Europe/Amsterdam").start.toISOString()).toBe("2026-10-31T23:00:00.000Z");
  });

  it("starts and ends the month at Jakarta midnight", () => {
    const { start, end } = monthRange({ year: 2026, month: 11 });
    expect(start.toISOString()).toBe("2026-10-31T17:00:00.000Z");
    expect(end.toISOString()).toBe("2026-11-30T17:00:00.000Z");
  });
});

describe("monthGrid", () => {
  it("covers the month in Monday-first weeks", () => {
    const weeks = monthGrid({ year: 2026, month: 11 }); // 1 Nov 2026 is a Sunday
    expect(weeks).toHaveLength(6);
    expect(weeks[0][0]).toMatchObject({ key: "2026-10-26", inMonth: false });
    expect(weeks[0][6]).toMatchObject({ key: "2026-11-01", day: 1, inMonth: true });
    expect(weeks.at(-1)!.at(-1)).toMatchObject({ key: "2026-12-06", inMonth: false });
    expect(weeks.flat().filter((d) => d.inMonth)).toHaveLength(30);
  });
  it("needs only four rows for a February that starts on Monday", () => {
    expect(monthGrid({ year: 2027, month: 2 })).toHaveLength(4);
  });
});

describe("byDay", () => {
  it("groups by Jakarta date", () => {
    const late = { start: new Date("2026-11-20T18:00:00Z") }; // 01:00 on the 21st in Jakarta
    const early = { start: new Date("2026-11-20T03:00:00Z") };
    const days = byDay([early, late], (i) => i.start);
    expect(days.get("2026-11-20")).toEqual([early]);
    expect(days.get("2026-11-21")).toEqual([late]);
    expect(byDay([late], (i) => i.start, "Europe/London").get("2026-11-20")).toEqual([late]);
  });
});

describe("exports", () => {
  it("formats UTC stamps", () => {
    expect(utcStamp(interview.start)).toBe("20261120T030000Z");
  });

  it("prefills Google Calendar with a one hour event", () => {
    const url = new URL(googleCalendarUrl(interview));
    expect(url.hostname).toBe("calendar.google.com");
    expect(url.searchParams.get("dates")).toBe("20261120T030000Z/20261120T040000Z");
    expect(url.searchParams.get("text")).toBe("Technical interview · Kantorku, Inc.");
    expect(url.searchParams.get("details")).toContain(interview.url);
    expect(url.searchParams.get("ctz")).toBe("Asia/Jakarta");
    expect(new URL(googleCalendarUrl(interview, "Asia/Makassar")).searchParams.get("ctz")).toBe("Asia/Makassar");
  });

  it("builds a valid .ics with escaped text and CRLF lines", () => {
    const ics = buildIcs([interview], new Date("2026-11-19T00:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("UID:act1@applytrack");
    expect(ics).toContain("DTSTART:20261120T030000Z\r\nDTEND:20261120T040000Z");
    expect(ics).toContain("SUMMARY:Technical interview · Kantorku\\, Inc.");
    expect(ics).toContain("TRIGGER:-PT1H");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  });

  it("folds long lines at 75 bytes", () => {
    const long = { ...interview, title: "Interview dengan panel engineering lengkap — sesi kedua ".repeat(3) };
    for (const line of buildIcs([long], new Date()).split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it("is an empty but valid calendar without interviews", () => {
    expect(buildIcs([], new Date())).not.toContain("VEVENT");
  });
});
