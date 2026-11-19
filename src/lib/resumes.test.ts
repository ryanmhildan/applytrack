import { describe, expect, it } from "vitest";
import { PLAN_INFO, canAddResume } from "./plans";
import { RESUME_MAX_BYTES, checkResumeFile, contentDisposition, resumeDisplayName, resumeStats } from "./resumes";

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

describe("response rate per CV", () => {
  it("counts only sent applications that used the CV", () => {
    const stats = resumeStats([
      { status: "WISHLIST", resumeId: "a" },
      { status: "APPLIED", resumeId: "a" },
      { status: "INTERVIEW", resumeId: "a" },
      { status: "REJECTED", resumeId: "a" },
      { status: "OFFER", resumeId: "b" },
      { status: "APPLIED", resumeId: null },
    ]);
    expect(stats.get("a")).toEqual({ sent: 3, responded: 2, interviews: 1, responseRate: 67, interviewRate: 33 });
    expect(stats.get("b")).toMatchObject({ sent: 1, responseRate: 100, interviewRate: 100 });
    expect(stats.size).toBe(2);
  });
});
