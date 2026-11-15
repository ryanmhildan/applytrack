import { describe, expect, it } from "vitest";
import { ApplicationSchema, SignupSchema } from "./validation";

const base = { company: "Acme", role: "Backend Engineer" };

describe("ApplicationSchema", () => {
  it("treats blank form fields as missing and defaults the status", () => {
    const r = ApplicationSchema.parse({ ...base, location: "  ", salaryMin: "", jobUrl: "" });
    expect(r).toEqual({ ...base, status: "WISHLIST" });
  });

  it("coerces numbers and dates from form strings", () => {
    const r = ApplicationSchema.parse({
      ...base,
      salaryMin: "10000000",
      salaryMax: "12000000",
      appliedAt: "2026-11-01",
      status: "APPLIED",
    });
    expect(r.salaryMin).toBe(10_000_000);
    expect(r.appliedAt).toBeInstanceOf(Date);
  });

  it("rejects a max salary lower than the min", () => {
    const r = ApplicationSchema.safeParse({ ...base, salaryMin: "5", salaryMax: "4" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["salaryMax"]);
  });

  it("only accepts http(s) job links", () => {
    expect(ApplicationSchema.safeParse({ ...base, jobUrl: "https://jobs.example.com/1" }).success).toBe(true);
    expect(ApplicationSchema.safeParse({ ...base, jobUrl: "javascript:alert(1)" }).success).toBe(false);
  });

  it("rejects unknown statuses and missing required fields", () => {
    expect(ApplicationSchema.safeParse({ ...base, status: "HIRED" }).success).toBe(false);
    expect(ApplicationSchema.safeParse({ company: " ", role: "x" }).success).toBe(false);
  });
});

describe("SignupSchema", () => {
  it("normalizes email and enforces password rules", () => {
    const ok = SignupSchema.parse({ name: "Andra", email: " ME@Example.COM ", password: "secret123" });
    expect(ok.email).toBe("me@example.com");
    expect(SignupSchema.safeParse({ name: "Andra", email: "me@example.com", password: "short1" }).success).toBe(false);
    expect(SignupSchema.safeParse({ name: "Andra", email: "me@example.com", password: "noNumbers" }).success).toBe(false);
  });
});
