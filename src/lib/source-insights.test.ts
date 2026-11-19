import { describe, expect, it } from "vitest";
import type { Status } from "./domain";
import { MIN_SAMPLE, sourceHighlight, sourceInsights } from "./source-insights";

const app = (status: Status, source: string | null, jobUrl: string | null = null) => ({ status, source, jobUrl });
const many = (n: number, status: Status, source: string | null, jobUrl: string | null = null) => Array.from({ length: n }, () => app(status, source, jobUrl));

describe("per-source insights", () => {
  it("groups by platform, from the source text or the job link", () => {
    const rows = sourceInsights([
      app("APPLIED", "LinkedIn"),
      app("INTERVIEW", "linkedin easy apply"),
      app("REJECTED", null, "https://www.linkedin.com/jobs/view/1"),
      app("WISHLIST", "Glints"),
    ]);
    const linkedin = rows.find((r) => r.name === "LinkedIn")!;
    expect(linkedin).toMatchObject({ total: 3, sent: 3, responded: 2, interviews: 1, responseRate: 67, interviewRate: 33 });
    // Nothing sent from Glints yet: listed after sources with sent applications.
    expect(rows.at(-1)).toMatchObject({ name: "Glints", sent: 0, responseRate: 0 });
  });

  it("puts every referral together, and keeps unknown separate", () => {
    const rows = sourceInsights([app("OFFER", "Referral dari Budi"), app("APPLIED", "referensi teman"), app("APPLIED", null), app("APPLIED", "Job fair UI")]);
    expect(rows.find((r) => r.kind === "referral")).toMatchObject({ total: 2, offers: 1, offerRate: 50 });
    expect(rows.find((r) => r.kind === "unknown")).toMatchObject({ total: 1 });
    expect(rows.find((r) => r.kind === "other")).toMatchObject({ name: "Job fair UI" });
  });

  it("marks sources with too few sent applications as not comparable", () => {
    const rows = sourceInsights([...many(MIN_SAMPLE - 1, "APPLIED", "Kalibrr"), ...many(MIN_SAMPLE, "APPLIED", "Glints")]);
    expect(rows.find((r) => r.name === "Kalibrr")!.reliable).toBe(false);
    expect(rows.find((r) => r.name === "Glints")!.reliable).toBe(true);
  });
});

describe("highlight", () => {
  it("names the best-answering source with enough data", () => {
    const rows = sourceInsights([
      ...many(4, "INTERVIEW", "Glints"),
      ...many(4, "APPLIED", "Glints"), // Glints: 4/8 = 50%
      ...many(1, "REJECTED", "LinkedIn"),
      ...many(9, "APPLIED", "LinkedIn"), // LinkedIn: 1/10 = 10%
      ...many(3, "OFFER", "Kalibrr"), // 100%, but only 3 sent
    ]);
    const h = sourceHighlight(rows);
    expect(h.kind).toBe("best");
    if (h.kind !== "best") return;
    expect(h.best.name).toBe("Glints");
    expect(h.runnerUp?.name).toBe("LinkedIn");
    expect(h.overallRate).toBe(38); // 8 of 21
  });

  it("says how many more are needed when no source has enough", () => {
    expect(sourceHighlight(sourceInsights([...many(3, "APPLIED", "Glints"), ...many(9, "APPLIED", null)]))).toEqual({ kind: "notEnough", needed: 2 });
  });
});
