import { describe, expect, it } from "vitest";
import en from "@/i18n/dictionaries/en";
import id from "@/i18n/dictionaries/id";
import { buildReminderEmail, followUpDueToday, jakartaDate } from "./reminders";
import { dayStart } from "./time-zone";
import { signUnsubscribeToken, verifyUnsubscribeToken, encryptSession } from "./token";

const SECRET = "test-secret-test-secret-test-secret-123";
// 07:00 WIB on 19 Nov 2026 is 00:00 UTC.
const MORNING = new Date("2026-11-19T00:00:00Z");

describe("Jakarta days", () => {
  it("rolls over at midnight WIB, not UTC", () => {
    expect(jakartaDate(new Date("2026-11-18T16:59:00Z"))).toBe("2026-11-18");
    expect(jakartaDate(new Date("2026-11-18T17:00:00Z"))).toBe("2026-11-19");
    expect(dayStart(MORNING).toISOString()).toBe("2026-11-18T17:00:00.000Z");
  });
});

describe("follow-up timing", () => {
  const daysAgo = (n: number) => new Date(MORNING.getTime() - n * 86_400_000);

  it("is due the day the threshold is reached, then once a week", () => {
    expect(followUpDueToday(daysAgo(13), MORNING, 14)).toBeNull();
    expect(followUpDueToday(daysAgo(14), MORNING, 14)).toBe(14);
    expect(followUpDueToday(daysAgo(15), MORNING, 14)).toBeNull();
    expect(followUpDueToday(daysAgo(21), MORNING, 14)).toBe(21);
  });

  it("counts days in the user's zone", () => {
    // 16:30 UTC on 4 Nov is 23:30 WIB (still the 4th) but 00:30 WITA on the 5th.
    const updated = new Date("2026-11-04T16:30:00Z");
    expect(followUpDueToday(updated, MORNING, 14)).toBeNull(); // day 15 in Jakarta
    expect(followUpDueToday(updated, MORNING, 14, "Asia/Makassar")).toBe(14);
  });

  it("counts Jakarta calendar days, whatever the hour of the last update", () => {
    // Updated 23:30 WIB on 4 Nov: 14 days later is 18 Nov, the 19th is day 15.
    expect(followUpDueToday(new Date("2026-11-04T16:30:00Z"), MORNING, 14)).toBeNull();
    expect(followUpDueToday(new Date("2026-11-04T17:30:00Z"), MORNING, 14)).toBe(14);
  });
});

describe("reminder email", () => {
  const base = {
    intl: "en-US",
    name: "Rina",
    appUrl: "https://applytrack.example.com",
    unsubscribeUrl: "https://applytrack.example.com/reminders/unsubscribe?token=abc",
    now: MORNING,
  };

  it("sends nothing when there is nothing to remind about", () => {
    expect(buildReminderEmail({ ...base, copy: en.reminders.email, interviews: [], followUps: [] })).toBeNull();
  });

  it("leads with today's interview and lists follow-ups", () => {
    const email = buildReminderEmail({
      ...base,
      copy: en.reminders.email,
      interviews: [
        { applicationId: "b", company: "Later Co", role: "PM", scheduledAt: new Date("2026-11-20T03:00:00Z") },
        { applicationId: "a", company: "Tokopedia", role: "Frontend Engineer", scheduledAt: new Date("2026-11-19T07:30:00Z"), note: "HR screening" },
      ],
      followUps: [{ applicationId: "c", company: "Gojek", role: "Data Analyst", days: 14 }],
    })!;
    expect(email.subject).toBe("Interview today: Tokopedia");
    expect(email.text).toContain("Today, 02:30 PM WIB: Frontend Engineer · Tokopedia (HR screening)");
    expect(email.text).toContain("Tomorrow, 10:00 AM WIB: PM · Later Co");
    expect(email.text).toContain("Data Analyst · Gojek, 14 days without news");
    expect(email.text).toContain("https://applytrack.example.com/applications/a");
    expect(email.html).toContain("https://applytrack.example.com/reminders/unsubscribe?token=abc");
  });

  it("uses the user's own zone for times, today and tomorrow", () => {
    // 00:00 UTC is 09:00 on the 19th in Jayapura; 15:30 UTC there is already 00:30 on the 20th.
    const email = buildReminderEmail({
      ...base,
      timeZone: "Asia/Jayapura",
      copy: en.reminders.email,
      interviews: [{ applicationId: "a", company: "Papua Tech", role: "QA", scheduledAt: new Date("2026-11-19T15:30:00Z") }],
      followUps: [],
    })!;
    expect(email.subject).toBe("Interview tomorrow: Papua Tech");
    expect(email.text).toContain("Tomorrow, 12:30 AM WIT: QA · Papua Tech");
  });

  it("writes the date for interviews after tomorrow", () => {
    const email = buildReminderEmail({
      ...base,
      copy: en.reminders.email,
      interviews: [{ applicationId: "d", company: "Kantorku", role: "Backend", scheduledAt: new Date("2026-11-23T03:00:00Z") }],
      followUps: [],
    })!;
    expect(email.subject).toBe("Interview on Monday, November 23: Kantorku");
    expect(email.text).toContain("Monday, November 23, 10:00 AM WIB: Backend · Kantorku");
  });

  it("writes Indonesian and escapes user text in HTML", () => {
    const email = buildReminderEmail({
      ...base,
      intl: "id-ID",
      copy: id.reminders.email,
      interviews: [],
      followUps: [{ applicationId: "x", company: "<b>Evil</b> & Co", role: "QA", days: 21 }],
    })!;
    expect(email.subject).toBe("1 lamaran sudah waktunya di-follow-up");
    expect(email.html).toContain("&lt;b&gt;Evil&lt;/b&gt; &amp; Co");
    expect(email.html).not.toContain("<b>Evil</b>");
  });
});

describe("unsubscribe links", () => {
  it("round-trips the user id", async () => {
    const token = await signUnsubscribeToken("user_1", SECRET);
    expect(await verifyUnsubscribeToken(token, SECRET)).toBe("user_1");
  });

  it("rejects tampered tokens and session tokens", async () => {
    const token = await signUnsubscribeToken("user_1", SECRET);
    expect(await verifyUnsubscribeToken(token + "x", SECRET)).toBeNull();
    expect(await verifyUnsubscribeToken(token, "another-secret-another-secret-12345")).toBeNull();
    const session = await encryptSession({ userId: "user_1", expiresAt: new Date(Date.now() + 60_000).toISOString(), version: 0 }, SECRET);
    expect(await verifyUnsubscribeToken(session, SECRET)).toBeNull();
  });
});
