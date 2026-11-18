import { describe, expect, it } from "vitest";
import { bookmarkletHref } from "./bookmarklet";
import { jobFromBookmarklet, parseSalaryText } from "./job-import";

describe("bookmarklet", () => {
  it("is a valid javascript: URL aimed at this app", () => {
    const href = bookmarkletHref("https://applytrack.example");
    expect(href.startsWith("javascript:")).toBe(true);
    const code = decodeURIComponent(href.slice("javascript:".length));
    expect(code).toContain('"https://applytrack.example" + "/applications/new?"');
    expect(() => new Function(code)).not.toThrow();
  });
});

describe("salary text", () => {
  it("reads rupiah ranges in the usual formats", () => {
    expect(parseSalaryText("Rp 8.000.000 – Rp 10.000.000 per month")).toEqual({ salaryMin: 8000000, salaryMax: 10000000 });
    expect(parseSalaryText("IDR 5jt - 7,5jt / bulan")).toEqual({ salaryMin: 5000000, salaryMax: 7500000 });
    expect(parseSalaryText("Rp 120 juta per tahun")).toEqual({ salaryMin: 10000000, salaryMax: 10000000 });
  });

  it("skips other currencies, hourly pay and text without amounts", () => {
    expect(parseSalaryText("$4,000 per month")).toEqual({});
    expect(parseSalaryText("Rp 50.000 per jam")).toEqual({});
    expect(parseSalaryText("Rp Competitive")).toEqual({});
  });
});

describe("job from bookmarklet data", () => {
  it("uses JobStreet's page labels when there is no structured data", () => {
    expect(
      jobFromBookmarklet({
        url: "https://id.jobstreet.com/id/job/95917845",
        title: "Software Engineer Job in Jakarta Raya - Jobstreet",
        role: "Software Engineer",
        company: "PT Dwi Cermat Indonesia",
        location: "Jakarta Raya (Hibrid)",
        salary: "Rp 8.000.000 – Rp 10.000.000 per month",
      }),
    ).toEqual({
      jobUrl: "https://id.jobstreet.com/id/job/95917845",
      source: "JobStreet",
      role: "Software Engineer",
      company: "PT Dwi Cermat Indonesia",
      location: "Jakarta Raya (Hibrid)",
      salaryMin: 8000000,
      salaryMax: 10000000,
    });
  });

  it("prefers structured data over page labels", () => {
    const ld = JSON.stringify({ "@type": "JobPosting", title: "Backend Engineer", hiringOrganization: { name: "Tiket.com" } });
    const job = jobFromBookmarklet({ url: "https://id.linkedin.com/jobs/view/1", ld, role: "Some heading" });
    expect(job).toMatchObject({ role: "Backend Engineer", company: "Tiket.com", source: "LinkedIn" });
  });

  it("can't be used to inject markup through the data", () => {
    const ld = '{"@type":"JobPosting","title":"QA</script><script>alert(1)</script>","hiringOrganization":"A"}';
    const job = jobFromBookmarklet({ url: "https://a.com/job", ld, title: "</title><b>x" });
    expect(job?.role).toBe("QA alert(1)");
  });

  it("needs a valid http(s) link", () => {
    expect(jobFromBookmarklet({ url: "javascript:alert(1)", role: "X" })).toBeNull();
    expect(jobFromBookmarklet({ role: "X" })).toBeNull();
  });
});
