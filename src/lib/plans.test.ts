import { describe, expect, it } from "vitest";
import { PLAN_INFO, canAddApplication, coverLettersLeft, isPlan, quotaMonth, quotaResetsOn, quotaUsage, yearlyMonthlyPrice } from "./plans";

describe("plans", () => {
  it("enforces each plan's application limit", () => {
    expect(canAddApplication("FREE", 29)).toBe(true);
    expect(canAddApplication("FREE", 30)).toBe(false);
    expect(canAddApplication("PLUS", 30)).toBe(true);
    expect(canAddApplication("PLUS", 200)).toBe(false);
    expect(canAddApplication("PRO", 10_000)).toBe(true);
  });

  it("orders plans by limit and price", () => {
    expect(PLAN_INFO.FREE.price).toBe(0);
    expect(PLAN_INFO.PLUS.price).toBeLessThan(PLAN_INFO.PRO.price);
    expect(PLAN_INFO.FREE.maxApplications!).toBeLessThan(PLAN_INFO.PLUS.maxApplications!);
    expect(PLAN_INFO.PRO.maxApplications).toBeNull();
  });

  it("reports quota usage, capped at 100%", () => {
    expect(quotaUsage("FREE", 15)).toBe(0.5);
    expect(quotaUsage("FREE", 45)).toBe(1);
    expect(quotaUsage("PRO", 500)).toBe(0);
  });

  it("validates plan ids", () => {
    expect(isPlan("PLUS")).toBe(true);
    expect(isPlan("plus")).toBe(false);
    expect(isPlan(undefined)).toBe(false);
  });
});

describe("yearly billing", () => {
  it("takes 20% off and rounds to whole thousands", () => {
    expect(yearlyMonthlyPrice("FREE")).toBe(0);
    expect(yearlyMonthlyPrice("PLUS")).toBe(23_000);
    expect(yearlyMonthlyPrice("PRO")).toBe(47_000);
  });
});

describe("cover letter quota", () => {
  it("counts months in WIB: 30 Nov 17:30 UTC is already 1 Dec in Jakarta", () => {
    expect(quotaMonth(new Date("2026-11-30T16:59:00Z"))).toBe("2026-11");
    expect(quotaMonth(new Date("2026-11-30T17:30:00Z"))).toBe("2026-12");
  });

  it("resets on the 1st of the next month, also across the year end", () => {
    expect(quotaResetsOn("2026-11").toISOString().slice(0, 10)).toBe("2026-12-01");
    expect(quotaResetsOn("2026-12").toISOString().slice(0, 10)).toBe("2027-01-01");
  });

  it("gives Free a few letters a month and paid plans no monthly limit", () => {
    const now = new Date("2026-11-15T03:00:00Z");
    const limit = PLAN_INFO.FREE.coverLettersPerMonth!;
    expect(coverLettersLeft("FREE", { month: null, used: 0 }, now)).toBe(limit);
    expect(coverLettersLeft("FREE", { month: "2026-11", used: 1 }, now)).toBe(limit - 1);
    expect(coverLettersLeft("FREE", { month: "2026-11", used: limit + 2 }, now)).toBe(0);
    // Last month's count no longer applies.
    expect(coverLettersLeft("FREE", { month: "2026-10", used: limit }, now)).toBe(limit);
    expect(coverLettersLeft("PLUS", { month: "2026-11", used: 50 }, now)).toBeNull();
    expect(coverLettersLeft("PRO", { month: null, used: 0 }, now)).toBeNull();
  });
});
