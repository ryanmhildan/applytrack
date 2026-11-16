import { describe, expect, it } from "vitest";
import { detectJobSource } from "./job-sources";

describe("detectJobSource", () => {
  it("recognizes platforms from the source text, case-insensitively", () => {
    expect(detectJobSource("LinkedIn")).toMatchObject({ kind: "platform", name: "LinkedIn" });
    expect(detectJobSource("via jobstreet")).toMatchObject({ kind: "platform", name: "JobStreet" });
    expect(detectJobSource("INDEED")).toMatchObject({ kind: "platform", name: "Indeed" });
  });

  it("falls back to the job URL host", () => {
    expect(detectJobSource(null, "https://id.indeed.com/viewjob?jk=1")).toMatchObject({ name: "Indeed" });
    expect(detectJobSource("", "https://www.linkedin.com/jobs/view/1")).toMatchObject({ name: "LinkedIn" });
  });

  it("classifies referrals, company websites and anything else", () => {
    expect(detectJobSource("Referral")).toMatchObject({ kind: "referral" });
    expect(detectJobSource("Website")).toMatchObject({ kind: "website" });
    expect(detectJobSource("Job fair kampus")).toEqual({ kind: "other", name: "Job fair kampus" });
  });

  it("returns null when nothing is known", () => {
    expect(detectJobSource(null)).toBeNull();
    expect(detectJobSource("  ", "not a url")).toBeNull();
  });
});
