import { describe, expect, it } from "vitest";
import { decodeEntities, descriptionText, foundAnything, parseJobPage, parseTitle } from "./job-import";

const page = (head: string) => `<!doctype html><html><head>${head}</head><body></body></html>`;
const ld = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`;

describe("job import: JSON-LD", () => {
  it("reads role, company, location and a monthly rupiah salary", () => {
    const html = page(
      ld({
        "@context": "https://schema.org/",
        "@type": "JobPosting",
        title: "Software Engineer",
        hiringOrganization: { "@type": "Organization", name: "PT Contoh Maju" },
        jobLocation: { "@type": "Place", address: { addressLocality: "Jakarta Barat", addressRegion: "DKI Jakarta" } },
        baseSalary: { currency: "IDR", value: { minValue: 5000000, maxValue: 7000000, unitText: "MONTH" } },
      }),
    );
    expect(parseJobPage(html, "https://glints.com/id/opportunities/jobs/x/1")).toEqual({
      jobUrl: "https://glints.com/id/opportunities/jobs/x/1",
      source: "Glints",
      role: "Software Engineer",
      company: "PT Contoh Maju",
      location: "Jakarta Barat, DKI Jakarta",
      salaryMin: 5000000,
      salaryMax: 7000000,
    });
  });

  it("decodes double-encoded entities like LinkedIn's", () => {
    const html = page(ld({ "@type": "JobPosting", title: "Engineer (Growth &amp;amp; Data)", hiringOrganization: { name: "Toko &amp; Co" } }));
    const job = parseJobPage(html, "https://id.linkedin.com/jobs/view/1");
    expect(job.role).toBe("Engineer (Growth & Data)");
    expect(job.company).toBe("Toko & Co");
    expect(job.source).toBe("LinkedIn");
  });

  it("finds the posting inside @graph and arrays", () => {
    const html = page(ld({ "@graph": [{ "@type": "WebSite" }, [{ "@type": ["JobPosting"], title: "Designer", hiringOrganization: "Studio" }]] }));
    expect(parseJobPage(html, "https://example.com/job").role).toBe("Designer");
  });

  it("marks remote jobs and skips a region already in the city", () => {
    const remote = page(ld({ "@type": "JobPosting", title: "Dev", hiringOrganization: "A", jobLocationType: "TELECOMMUTE" }));
    expect(parseJobPage(remote, "https://a.com").location).toBe("Remote");
    const same = page(ld({ "@type": "JobPosting", title: "Dev", hiringOrganization: "A", jobLocation: { address: { addressLocality: "Bandung", addressRegion: "Bandung" } } }));
    expect(parseJobPage(same, "https://a.com").location).toBe("Bandung");
  });

  it("converts yearly pay to monthly and ignores other currencies or hourly pay", () => {
    const salary = (baseSalary: unknown) =>
      parseJobPage(page(ld({ "@type": "JobPosting", title: "Dev", hiringOrganization: "A", baseSalary })), "https://a.com");
    expect(salary({ currency: "IDR", value: { value: 120000000, unitText: "YEAR" } })).toMatchObject({ salaryMin: 10000000, salaryMax: 10000000 });
    expect(salary({ currency: "USD", value: { minValue: 5000, unitText: "MONTH" } }).salaryMin).toBeUndefined();
    expect(salary({ currency: "IDR", value: { minValue: 50000, unitText: "HOUR" } }).salaryMin).toBeUndefined();
  });

  it("survives a malformed JSON-LD block", () => {
    const html = page(`<script type="application/ld+json">{ not json</script>${ld({ "@type": "JobPosting", title: "QA", hiringOrganization: "B" })}`);
    expect(parseJobPage(html, "https://a.com").role).toBe("QA");
  });
});

describe("job import: page title fallback", () => {
  it("reads common title shapes", () => {
    expect(parseTitle("Maintenance Engineer at PT Akhdani Reka Solusi")).toMatchObject({ role: "Maintenance Engineer", company: "PT Akhdani Reka Solusi" });
    expect(parseTitle("Lowongan Software Engineer di PT. MUAT LOGISTIK INDONESIA,  | Glints")).toMatchObject({
      role: "Software Engineer",
      company: "PT. MUAT LOGISTIK INDONESIA",
    });
    expect(parseTitle("Data Analyst di Tiket.com — Jakarta Raya, Indonesia | LinkedIn Jobs")).toEqual({
      role: "Data Analyst",
      company: "Tiket.com",
      location: "Jakarta Raya",
    });
    expect(parseTitle("Careers")).toEqual({});
  });

  it("uses og:title when there is no JSON-LD, and only fills what is missing", () => {
    const html = page(`<meta property="og:title" content="Product Manager at Bayarin"><title>Bayarin</title>`);
    expect(parseJobPage(html, "https://www.kalibrr.com/c/bayarin/jobs/1")).toMatchObject({
      role: "Product Manager",
      company: "Bayarin",
      source: "Kalibrr",
    });
  });
});

describe("job import: unknown pages", () => {
  it("keeps the link and host as source when nothing is found", () => {
    const job = parseJobPage(page("<title>Just a moment...</title>"), "https://careers.example.co.id/jobs/42");
    expect(job).toEqual({ jobUrl: "https://careers.example.co.id/jobs/42", source: "careers.example.co.id" });
    expect(foundAnything(job)).toBe(false);
  });

  it("decodes numeric entities", () => {
    expect(decodeEntities("R&#38;D &#x2014; Ops")).toBe("R&D — Ops");
  });
});

describe("job import: the job description", () => {
  const ad =
    "&lt;p&gt;Build our &lt;strong&gt;ordering dashboard&lt;/strong&gt; with a small team.&lt;/p&gt;" +
    "&lt;ul&gt;&lt;li&gt;React &amp;amp; TypeScript&lt;/li&gt;&lt;li&gt;Testing with Playwright&lt;/li&gt;&lt;/ul&gt;";

  it("reads the JobPosting description as plain text, with list items on their own lines", () => {
    const html = `<script type="application/ld+json">${JSON.stringify({
      "@type": "JobPosting",
      title: "Frontend Developer",
      hiringOrganization: { name: "PT Kopi Digital" },
      description: ad,
    })}</script>`;
    expect(parseJobPage(html, "https://glints.com/id/opportunities/jobs/1").description).toBe(
      "Build our ordering dashboard with a small team.\n- React & TypeScript\n- Testing with Playwright",
    );
  });

  it("drops what is too short to be an ad, and anything that isn't text", () => {
    expect(descriptionText("<p>Apply now</p>")).toBeUndefined();
    expect(descriptionText(42)).toBeUndefined();
  });

  it("keeps < and > in plain text, and cuts a very long ad", () => {
    expect(descriptionText("Salary <15 juta, experience >2 years, for a frontend developer role in South Jakarta, hybrid.", { html: false })).toContain(
      "<15 juta, experience >2 years",
    );
    expect(descriptionText("x ".repeat(5000))!.length).toBeLessThanOrEqual(6000);
  });
});
