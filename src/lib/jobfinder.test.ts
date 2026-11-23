import { describe, expect, it } from "vitest";
import {
  ALL_INDONESIA_LOCATIONS,
  ALL_JOB_TYPES,
  CURATED_JOBS,
  analyzeCvText,
  computeSkillMatch,
  filterJobs,
  getMatchedSkills,
  jobSearchUrl,
  jobToImportedJob,
  parseCvProfile,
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

  it("reads skills from CV text, with contact details redacted from the summary", () => {
    const text =
      "Senior Frontend Engineer with 4 years experience in React, TypeScript, Next.js, Tailwind CSS, Node.js, and PostgreSQL. Email: test.user@gmail.com Phone: +62 811 2233 4455";
    const profile = analyzeCvText(text);
    expect(profile.readable).toBe(true);
    expect(profile.summary).not.toContain("test.user@gmail.com");
    expect(profile.summary).not.toContain("811 2233 4455");
    expect(profile.skills).toEqual(expect.arrayContaining(["React", "TypeScript", "Next.js", "Tailwind CSS", "Node.js", "PostgreSQL"]));
    expect(profile.preferredRoles.length).toBeGreaterThan(0);
  });

  it("never guesses skills from the file name when the PDF has no text", () => {
    const profile = analyzeCvText("");
    expect(profile.readable).toBe(false);
    expect(profile.skills).toEqual([]);
    expect(profile.preferredRoles).toEqual([]);
    expect(profile.summary).toBe("");
  });

  it("reads stored profiles back, and treats malformed JSON as not analyzed", () => {
    const stored = analyzeCvText("Go and PostgreSQL backend developer");
    expect(parseCvProfile(JSON.parse(JSON.stringify(stored)))).toEqual(stored);
    expect(parseCvProfile(null)).toBeNull();
    expect(parseCvProfile({ summary: "no skills list" })).toBeNull();
    expect(parseCvProfile({ skills: ["Go", 3], source: "other" })).toMatchObject({ skills: ["Go"], source: "local", readable: true });
  });

  it("is a sample catalog: made-up companies, and links that search the role on each job board", () => {
    for (const job of CURATED_JOBS) {
      expect(job.url).toBe(jobSearchUrl(job.sourcePlatform, job.title, job.location));
      expect(job).not.toHaveProperty("postedDaysAgo");
    }
    expect(CURATED_JOBS.map((j) => j.company)).not.toContain("Tokopedia");
    expect(jobSearchUrl("JobStreet", "Frontend Developer", "Jakarta, DKI Jakarta")).toBe(
      "https://id.jobstreet.com/id/frontend-developer-jobs/in-jakarta",
    );
    expect(jobSearchUrl("LinkedIn", "Remote Golang Engineer", "Remote Friendly / Work from Anywhere")).toBe(
      "https://www.linkedin.com/jobs/search/?keywords=Remote%20Golang%20Engineer&location=Indonesia",
    );
    expect(jobSearchUrl("Glints", "Mobile App Developer (Flutter/React Native)")).toBe(
      "https://glints.com/id/opportunities/jobs/explore?keyword=Mobile%20App%20Developer&country=ID",
    );
    expect(jobSearchUrl("Indeed", "Data Analyst", "Bandung, Jawa Barat")).toBe("https://id.indeed.com/jobs?q=Data%20Analyst&l=Bandung");
  });

  it("matches candidate CV skills against job listings and computes skill match percentage", () => {
    const job = CURATED_JOBS.find((j) => j.id === "job-frontend-developer")!;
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

    const byQuery = filterJobs(CURATED_JOBS, { query: "Wisata Nusa" });
    expect(byQuery).toHaveLength(1);
    expect(byQuery[0].company).toBe("Wisata Nusa");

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

    const bySaved = filterJobs(CURATED_JOBS, { activeTab: "saved", savedJobIds: ["job-data-analyst"] });
    expect(bySaved).toHaveLength(1);
    expect(bySaved[0].id).toBe("job-data-analyst");
  });

  it("converts a catalog Job into an ImportedJob ready for ApplicationForm", () => {
    const job = CURATED_JOBS[0];
    const imported = jobToImportedJob(job);
    expect(imported.company).toBe(job.company);
    expect(imported.role).toBe(job.title);
    expect(imported.location).toBe(job.location);
    expect(imported.source).toBe(job.sourcePlatform);
    expect(imported.jobUrl).toBe("");
    expect(imported.salaryMin).toBe(job.salaryMin);
    expect(imported.salaryMax).toBe(job.salaryMax);
  });
});
