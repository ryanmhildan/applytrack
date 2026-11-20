import { describe, expect, it } from "vitest";
import { PLAN_INFO, canAddResume } from "./plans";
import { RESUME_MAX_BYTES, checkResumeFile, contentDisposition, firstReplyAt, funnel, resumeDisplayName, resumeHighlight, resumeStats } from "./resumes";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("CV uploads", () => {
  it("accepts PDFs by their signature only", () => {
    expect(checkResumeFile(bytes("%PDF-1.7\n..."))).toBeNull();
    expect(checkResumeFile(bytes("﻿ %PDF-1.4"))).toBeNull();
    expect(checkResumeFile(bytes("<html><script>alert(1)</script>"))).toBe("notPdf");
    expect(checkResumeFile(new Uint8Array())).toBe("missing");
    expect(checkResumeFile(new Uint8Array(RESUME_MAX_BYTES + 1))).toBe("tooBig");
  });

  it("names the CV from the typed name, else the file", () => {
    expect(resumeDisplayName("  CV Frontend   v3 ", "x.pdf")).toBe("CV Frontend v3");
    expect(resumeDisplayName("", "Rina_CV-2026.pdf")).toBe("Rina CV 2026");
    expect(resumeDisplayName(null, ".pdf")).toBe("CV");
  });

  it("makes a download name that can't break the header", () => {
    expect(contentDisposition('evil"\r\nX-Header: 1.pdf')).toBe(`attachment; filename="evilX-Header: 1.pdf"; filename*=UTF-8''evilX-Header%3A%201.pdf`);
    expect(contentDisposition("CV Rina – Café.pdf")).toBe(`attachment; filename="CV Rina _ Caf_.pdf"; filename*=UTF-8''CV%20Rina%20%E2%80%93%20Caf%C3%A9.pdf`);
  });

  it("limits CVs per plan", () => {
    expect(canAddResume("FREE", PLAN_INFO.FREE.maxResumes! - 1)).toBe(true);
    expect(canAddResume("FREE", PLAN_INFO.FREE.maxResumes!)).toBe(false);
    expect(canAddResume("PLUS", 9)).toBe(true);
    expect(canAddResume("PRO", 1000)).toBe(true);
  });
});

describe("statistics per CV", () => {
  it("counts only sent applications that used the CV", () => {
    const stats = resumeStats([
      { status: "WISHLIST", resumeId: "a" },
      { status: "APPLIED", resumeId: "a" },
      { status: "INTERVIEW", resumeId: "a" },
      { status: "REJECTED", resumeId: "a" },
      { status: "OFFER", resumeId: "b" },
      { status: "APPLIED", resumeId: null },
    ]);
    expect(stats.get("a")).toEqual({
      sent: 3, responded: 2, interviews: 1, offers: 0, rejected: 1, waiting: 1,
      responseRate: 67, interviewRate: 33, offerRate: 0, replyDays: null, reliable: false,
    });
    expect(stats.get("b")).toMatchObject({ sent: 1, offers: 1, responseRate: 100, interviewRate: 100, offerRate: 100 });
    expect(stats.size).toBe(2);
  });

  it("takes the median days to the first answer, ignoring unanswered ones", () => {
    const sentAt = new Date("2026-11-01T03:00:00Z");
    const after = (days: number) => new Date(sentAt.getTime() + days * 86_400_000);
    const row = funnel([
      { status: "INTERVIEW", resumeId: "a", sentAt, repliedAt: after(3) },
      { status: "REJECTED", resumeId: "a", sentAt, repliedAt: after(10) },
      { status: "OFFER", resumeId: "a", sentAt, repliedAt: after(5) },
      { status: "APPLIED", resumeId: "a", sentAt, repliedAt: after(1) }, // not an answer
      { status: "INTERVIEW", resumeId: "a", sentAt, repliedAt: null },
    ]);
    expect(row.replyDays).toBe(5);
    expect(row.reliable).toBe(true);
    expect(funnel([{ status: "INTERVIEW", resumeId: "a", sentAt, repliedAt: after(2) }, { status: "REJECTED", resumeId: "a", sentAt, repliedAt: after(5) }]).replyDays).toBe(4);
  });

  it("finds the first answer in the timeline", () => {
    const sentAt = new Date("2026-11-01T03:00:00Z");
    const at = (iso: string) => new Date(iso);
    expect(
      firstReplyAt(sentAt, [
        { type: "CREATED", message: "Wishlist", createdAt: at("2026-10-30T00:00:00Z") },
        { type: "STATUS_CHANGED", message: "Wishlist → Applied", createdAt: sentAt },
        { type: "NOTE", message: "Called → no answer", createdAt: at("2026-11-02T00:00:00Z") },
        { type: "STATUS_CHANGED", message: "Applied → Rejected", createdAt: at("2026-11-09T00:00:00Z") },
        { type: "INTERVIEW", message: "HR screening", createdAt: at("2026-11-05T00:00:00Z") },
      ])?.toISOString(),
    ).toBe("2026-11-05T00:00:00.000Z");
    expect(firstReplyAt(sentAt, [{ type: "STATUS_CHANGED", message: "Wishlist → Applied", createdAt: sentAt }])).toBeNull();
    // An old rejection from before this application was (re)sent doesn't count.
    expect(firstReplyAt(sentAt, [{ type: "STATUS_CHANGED", message: "Applied → Rejected", createdAt: at("2026-10-01T00:00:00Z") }])).toBeNull();
  });

  it("names the CV with the best interview rate once it has enough data", () => {
    const apps = (resumeId: string, interviews: number, applied: number) => [
      ...Array.from({ length: interviews }, () => ({ status: "INTERVIEW" as const, resumeId })),
      ...Array.from({ length: applied }, () => ({ status: "APPLIED" as const, resumeId })),
    ];
    const all = [...apps("backend", 4, 3), ...apps("fullstack", 1, 6), ...apps("new", 2, 0), { status: "APPLIED" as const, resumeId: null }];
    const highlight = resumeHighlight(resumeStats(all), funnel(all));
    expect(highlight).toEqual({ kind: "best", id: "backend", rate: 57, overall: 41, runnerUp: { id: "fullstack", rate: 14 } });

    expect(resumeHighlight(resumeStats(apps("a", 1, 2)), funnel(apps("a", 1, 2)))).toEqual({ kind: "notEnough", needed: 2 });
    expect(resumeHighlight(new Map(), funnel([]))).toEqual({ kind: "notEnough", needed: 5 });
  });
});
