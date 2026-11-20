import { describe, expect, it } from "vitest";
import { dayKey, dayStart, daysBetween, isTimeZone, parseLocalDateTime, zoneLabel, zoneOf, zonedInstant } from "./time-zone";

describe("zone names", () => {
  it("accepts real IANA zones only", () => {
    expect(isTimeZone("Asia/Makassar")).toBe(true);
    expect(isTimeZone("America/Argentina/Buenos_Aires")).toBe(true);
    expect(isTimeZone("Mars/Olympus")).toBe(false);
    expect(isTimeZone("")).toBe(false);
    expect(isTimeZone("<script>")).toBe(false);
    expect(isTimeZone(42)).toBe(false);
  });
  it("falls back to Jakarta", () => {
    expect(zoneOf(null)).toBe("Asia/Jakarta");
    expect(zoneOf("nope")).toBe("Asia/Jakarta");
    expect(zoneOf("Asia/Jayapura")).toBe("Asia/Jayapura");
  });
  it("uses Indonesian names for Indonesian zones", () => {
    expect(zoneLabel("Asia/Jakarta")).toBe("WIB");
    expect(zoneLabel("Asia/Pontianak")).toBe("WIB");
    expect(zoneLabel("Asia/Makassar")).toBe("WITA");
    expect(zoneLabel("Asia/Jayapura")).toBe("WIT");
    expect(zoneLabel("Asia/Singapore", "en-US")).toBe("GMT+8");
  });
});

describe("parseLocalDateTime", () => {
  it("reads a datetime-local value as wall time in the zone, whatever the server's zone", () => {
    expect(parseLocalDateTime("2026-11-20T10:00")?.toISOString()).toBe("2026-11-20T03:00:00.000Z");
    expect(parseLocalDateTime("2026-11-20T10:00", "Asia/Makassar")?.toISOString()).toBe("2026-11-20T02:00:00.000Z");
    expect(parseLocalDateTime("2026-11-20T10:00", "Asia/Jayapura")?.toISOString()).toBe("2026-11-20T01:00:00.000Z");
    expect(parseLocalDateTime("2026-11-20T00:30:15")?.toISOString()).toBe("2026-11-19T17:30:15.000Z");
  });
  it("handles daylight saving zones", () => {
    expect(parseLocalDateTime("2026-07-01T09:00", "Europe/Amsterdam")?.toISOString()).toBe("2026-07-01T07:00:00.000Z");
    expect(parseLocalDateTime("2026-12-01T09:00", "Europe/Amsterdam")?.toISOString()).toBe("2026-12-01T08:00:00.000Z");
    // 02:30 doesn't exist on 29 March 2026 in Amsterdam: it lands an hour later.
    expect(parseLocalDateTime("2026-03-29T02:30", "Europe/Amsterdam")?.toISOString()).toBe("2026-03-29T01:30:00.000Z");
  });
  it("keeps values that carry their own zone", () => {
    expect(parseLocalDateTime("2026-11-20T10:00:00Z", "Asia/Makassar")?.toISOString()).toBe("2026-11-20T10:00:00.000Z");
  });
  it("rejects blanks, nonsense and impossible dates", () => {
    expect(parseLocalDateTime("")).toBeUndefined();
    expect(parseLocalDateTime("tomorrow")).toBeUndefined();
    expect(parseLocalDateTime(undefined)).toBeUndefined();
    expect(parseLocalDateTime("2026-02-31T10:00")).toBeUndefined();
    expect(parseLocalDateTime("2026-11-20T25:00")).toBeUndefined();
  });
});

describe("days", () => {
  const at = new Date("2026-11-19T16:30:00Z"); // 23:30 WIB, 00:30 WITA the next day

  it("depend on the zone", () => {
    expect(dayKey(at, "Asia/Jakarta")).toBe("2026-11-19");
    expect(dayKey(at, "Asia/Makassar")).toBe("2026-11-20");
    expect(dayStart(at, "Asia/Makassar").toISOString()).toBe("2026-11-19T16:00:00.000Z");
    expect(daysBetween(new Date("2026-11-19T10:00:00Z"), at, "Asia/Jakarta")).toBe(0);
    expect(daysBetween(new Date("2026-11-19T10:00:00Z"), at, "Asia/Makassar")).toBe(1);
  });
  it("builds instants from wall time", () => {
    expect(zonedInstant("Asia/Jayapura", 2026, 1, 1).toISOString()).toBe("2025-12-31T15:00:00.000Z");
  });
});
