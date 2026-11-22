import { describe, expect, it } from "vitest";
import {
  ALL_INDONESIA_LOCATIONS,
  ALL_JOB_TYPES,
  CURATED_JOBS,
  analyzeCvBytes,
  computeSkillMatch,
  extractPdfPlainText,
  filterJobs,
  getMatchedSkills,
  jobToImportedJob,
  redactContactDetails,
  type CVProfile,
} from "./jobfinder";

describe("jobfinder pure logic", () => {
  it("provides 38-province locations, job types, and curated jobs with numeric IDR salaries", () => {
    expect(ALL_INDONESIA_LOCATIONS.length).toBeGreaterThan(200);
    expect(ALL_INDONESIA_LOCATIONS).toContain("Kota Adm. Jakarta Selatan");
    expect(ALL_INDONESIA_LOCATIONS).toContain("Kab. Aceh Tenggara");
    expect(ALL_JOB_TYPES).toContain("Full Time");
    expect(CURATED_JOBS.length).toBeGreaterThanOrEqual(14);
    const first = CURATED_JOBS[0];
    expect(first.salaryMin).toBeGreaterThan(0);
    expect(first.salaryMax).toBeGreaterThanOrEqual(first.salaryMin!);
  });

  it("redacts email and phone PII from CV text", () => {
    const raw = "Contact: budi.santoso@example.com or +62 812-3456-7890. Skilled in React, TypeScript, and PostgreSQL.";
    const clean = redactContactDetails(raw);
    expect(clean).not.toContain("budi.santoso@example.com");
    expect(clean).not.toContain("812-3456-7890");
    expect(clean).toContain("[email redacted]");
    expect(clean).toContain("[phone redacted]");
    expect(clean).toContain("React, TypeScript, and PostgreSQL");
  });

  it("extracts readable text and skills from PDF bytes without external dependencies", () => {
    const pdfContent = `%PDF-1.4
1 0 obj
<< /Type /Catalog >>
endobj
2 0 obj
<< /Length 120 >>
stream
BT
(Senior Frontend Engineer with 4 years experience in React, TypeScript, Next.js, Tailwind CSS, Node.js, and PostgreSQL.) Tj
(Email: test.user@gmail.com Phone: +62 811 2233 4455) Tj
ET
endstream
endobj
%%EOF`;
    const bytes = new TextEncoder().encode(pdfContent);
    const text = extractPdfPlainText(bytes);
    expect(text).toContain("React");
    expect(text).toContain("TypeScript");

    const profile = analyzeCvBytes(bytes, "CV Frontend v3");
    expect(profile.summary).not.toContain("test.user@gmail.com");
    expect(profile.summary).not.toContain("811 2233 4455");
    expect(profile.skills).toEqual(expect.arrayContaining(["React", "TypeScript", "Next.js", "Tailwind CSS", "Node.js", "PostgreSQL"]));
    expect(profile.preferredRoles.length).toBeGreaterThan(0);
  });

  it("matches candidate CV skills against job listings and computes skill match percentage", () => {
    const job = CURATED_JOBS.find((j) => j.id === "job-traveloka-frontend")!;
    const profile: CVProfile = {
      summary: "Frontend engineer",
      skills: ["React", "TypeScript", "Next.js", "Go"],
      experienceSummary: "3 years",
      educationSummary: "S1",
      preferredRoles: ["Frontend Developer"],
    };
    const matched = getMatchedSkills(job, profile);
    expect(matched).toEqual(["React", "TypeScript", "Next.js"]);
    const score = computeSkillMatch(job, profile);
    expect(score).toBe(50); // 3 of 6 job skills
  });

  it("filters jobs by query, multi-location, job type, experience, salary range, platform, and tab", () => {
    const profile: CVProfile = {
      summary: "Frontend engineer",
      skills: ["React", "TypeScript", "Next.js"],
      experienceSummary: "3 years",
      educationSummary: "S1",
      preferredRoles: ["Frontend Developer"],
    };

    const byQuery = filterJobs(CURATED_JOBS, { query: "Traveloka" });
    expect(byQuery).toHaveLength(1);
    expect(byQuery[0].company).toBe("Traveloka");

    const byLocation = filterJobs(CURATED_JOBS, { selectedLocations: ["Kota Bandung"] });
    expect(byLocation.every((j) => j.location.toLowerCase().includes("bandung"))).toBe(true);

    const byType = filterJobs(CURATED_JOBS, { selectedJobTypes: ["Part Time"] });
    expect(byType.length).toBeGreaterThan(0);
    expect(byType.every((j) => j.type === "Part Time")).toBe(true);

    const byExperience = filterJobs(CURATED_JOBS, { experienceLevel: "Fresh Graduate" });
    expect(byExperience.some((j) => j.id === "job-intern-uiux")).toBe(true);

    const bySalary = filterJobs(CURATED_JOBS, { salaryRange: "gt20m" });
    expect(bySalary.every((j) => (j.salaryMax ?? 0) > 20_000_000)).toBe(true);

    const byCustomSalary = filterJobs(CURATED_JOBS, {
      customSalaryMin: 18_000_000,
      customSalaryMax: 25_000_000,
    });
    expect(byCustomSalary.length).toBeGreaterThan(0);
    expect(
      byCustomSalary.every(
        (j) => (j.salaryMax ?? 0) >= 18_000_000 && (j.salaryMin ?? 0) <= 25_000_000,
      ),
    ).toBe(true);

    const byRecommended = filterJobs(CURATED_JOBS, { activeTab: "recommended", profile });
    expect(byRecommended.length).toBeGreaterThan(0);
    expect(byRecommended.every((j) => getMatchedSkills(j, profile).length > 0)).toBe(true);

    const bySaved = filterJobs(CURATED_JOBS, { activeTab: "saved", savedJobIds: ["job-bca-data-analyst"] });
    expect(bySaved).toHaveLength(1);
    expect(bySaved[0].id).toBe("job-bca-data-analyst");
  });

  it("converts a catalog Job into an ImportedJob ready for ApplicationForm", () => {
    const job = CURATED_JOBS[0];
    const imported = jobToImportedJob(job);
    expect(imported.company).toBe(job.company);
    expect(imported.role).toBe(job.title);
    expect(imported.location).toBe(job.location);
    expect(imported.source).toBe(job.sourcePlatform);
    expect(imported.jobUrl).toBe(job.url);
    expect(imported.salaryMin).toBe(job.salaryMin);
    expect(imported.salaryMax).toBe(job.salaryMax);
  });
});
