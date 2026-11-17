import { describe, expect, it } from "vitest";
import { PLAN_INFO, canAddApplication, isPlan, quotaUsage, yearlyMonthlyPrice } from "./plans";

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
