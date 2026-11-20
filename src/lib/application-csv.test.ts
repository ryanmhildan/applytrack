import { describe, expect, it } from "vitest";
import { detectDelimiter, parseCsv, toCsv } from "./csv";
import {
  applicationsCsv,
  decideImport,
  duplicateKey,
  mapColumns,
  parseDate,
  parseMoney,
  parseStatus,
  readImport,
  readRow,
  type ExportHeaders,
} from "./application-csv";

describe("CSV files", () => {
  it("reads quotes, escaped quotes, line breaks inside fields, BOM and CRLF", () => {
    const text = '﻿Company,Notes\r\n"Acme, Inc.","He said ""hi""\nthen left"\r\n\r\nGojek,\r\n';
    expect(parseCsv(text)).toEqual([
      ["Company", "Notes"],
      ["Acme, Inc.", 'He said "hi"\nthen left'],
      ["Gojek", ""],
    ]);
  });

  it("detects the separator Excel used", () => {
    expect(detectDelimiter("Perusahaan;Posisi;Status\nA;B;C")).toBe(";");
    expect(detectDelimiter("Company\tRole\nA\tB")).toBe("\t");
    expect(detectDelimiter('"A;B",Role\n')).toBe(",");
    expect(parseCsv("Perusahaan;Posisi\nTokopedia;Backend")).toEqual([["Perusahaan", "Posisi"], ["Tokopedia", "Backend"]]);
  });

  it("writes a file that reads back the same, with formulas disarmed", () => {
    const csv = toCsv([["Company", "Notes"], ["=HYPERLINK(\"x\")", 'a "quote", and\nline'], ["-cmd", 15000000]]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(parseCsv(csv)).toEqual([
      ["Company", "Notes"],
      ["'=HYPERLINK(\"x\")", 'a "quote", and\nline'],
      ["'-cmd", "15000000"],
    ]);
  });
});

describe("columns and values", () => {
  it("recognizes English and Indonesian headers", () => {
    expect(mapColumns(["Perusahaan", "Posisi", "Status", "Tanggal Lamar", "Link Lowongan", "Gaji", "Catatan", "Kolom Lain"])).toEqual([
      "company", "role", "status", "appliedAt", "jobUrl", "salary", "notes", null,
    ]);
    expect(mapColumns(["Company Name", "Job Title", "Date Applied", "Salary Min", "Salary Max", "CV"])).toEqual([
      "company", "role", "appliedAt", "salaryMin", "salaryMax", "cv",
    ]);
    // The second "Company" column is ignored.
    expect(mapColumns(["Company", "Company"])).toEqual(["company", null]);
  });

  it("understands status words", () => {
    expect(parseStatus("Ditolak")).toBe("REJECTED");
    expect(parseStatus("sudah lamar")).toBe("APPLIED");
    expect(parseStatus("HR Interview tahap 2")).toBe("INTERVIEW");
    expect(parseStatus("Psikotes")).toBe("INTERVIEW");
    expect(parseStatus("Offer")).toBe("OFFER");
    expect(parseStatus("???")).toBeNull();
  });

  it("reads dates the way they are written in Indonesia", () => {
    const iso = (s: string) => parseDate(s)?.toISOString().slice(0, 10) ?? null;
    expect(iso("2026-11-20")).toBe("2026-11-20");
    expect(iso("20/11/2026")).toBe("2026-11-20");
    expect(iso("05-03-2026")).toBe("2026-03-05");
    expect(iso("11/20/2026")).toBe("2026-11-20"); // can only be month first
    expect(iso("20.11.26")).toBe("2026-11-20");
    expect(iso("46346")).toBe("2026-11-20"); // Excel serial
    expect(iso("31/02/2026")).toBeNull();
    expect(iso("kemarin")).toBeNull();
  });

  it("reads rupiah amounts and ranges", () => {
    expect(parseMoney("15000000")).toEqual({ min: 15_000_000, max: 15_000_000 });
    expect(parseMoney("15.000.000")).toEqual({ min: 15_000_000, max: 15_000_000 });
    expect(parseMoney("Rp 8.000.000 - Rp 10.000.000")).toEqual({ min: 8_000_000, max: 10_000_000 });
    expect(parseMoney("15-22 jt")).toEqual({ min: 15_000_000, max: 22_000_000 });
    expect(parseMoney("7,5 juta")).toEqual({ min: 7_500_000, max: 7_500_000 });
    expect(parseMoney("")).toEqual({});
    expect(parseMoney("negotiable")).toBeNull();
  });
});

describe("rows", () => {
  const columns = mapColumns(["Company", "Role", "Status", "Applied on", "Job link", "Salary", "CV", "Notes"]);

  it("cleans a row and drops unreadable optional values with a warning", () => {
    const row = readRow(["  Tokopedia ", "Backend   Engineer", "wawancara", "tomorrow", "javascript:alert(1)", "15-22 jt", "CV Backend", "Line 1\r\nLine 2"], columns, 2);
    expect(row).toEqual({
      line: 2,
      ok: true,
      warnings: ["date", "url"],
      data: {
        company: "Tokopedia",
        role: "Backend Engineer",
        status: "INTERVIEW",
        location: undefined,
        source: undefined,
        jobUrl: undefined,
        salaryMin: 15_000_000,
        salaryMax: 22_000_000,
        appliedAt: undefined,
        cv: "CV Backend",
        notes: "Line 1\nLine 2",
      },
    });
  });

  it("guesses the status from the date when there is none", () => {
    const dated = readRow(["A", "B", "", "2026-11-01", "", "", "", ""], columns, 2);
    const undated = readRow(["A", "B", "", "", "", "", "", ""], columns, 3);
    expect(dated.ok && dated.data.status).toBe("APPLIED");
    expect(undated.ok && undated.data.status).toBe("WISHLIST");
    const unknown = readRow(["A", "B", "maybe", "", "", "", "", ""], columns, 4);
    expect(unknown.ok && unknown.warnings).toEqual(["status"]);
  });

  it("skips rows without company or role, or with text that is too long", () => {
    expect(readRow(["", "Engineer"], columns, 5)).toEqual({ line: 5, ok: false, problems: ["company"], company: "", role: "Engineer" });
    expect(readRow(["X".repeat(101), "Engineer"], columns, 6)).toMatchObject({ ok: false, problems: ["tooLong"] });
  });
});

describe("whole imports", () => {
  it("needs company and role columns", () => {
    expect(readImport("")).toEqual({ ok: false, error: "empty" });
    expect(readImport("foo,bar\n1,2")).toEqual({ ok: false, error: "noHeader" });
    expect(readImport("Company,Status\nA,Applied")).toEqual({ ok: false, error: "missingColumns", missing: ["role"] });
  });

  it("skips duplicates and stops at the plan's room", () => {
    const plan = readImport("Company,Role\nGojek,Backend\ngojek , backend\nTokopedia,Frontend\n,Nameless\nShopee,QA\nBukalapak,PM");
    if (!plan.ok) throw new Error("expected a plan");
    const existing = new Set([duplicateKey("Shopee", "QA")]);
    const decision = decideImport(plan.rows, existing, 2, true);
    expect(decision.create.map((r) => r.data.company)).toEqual(["Gojek", "Tokopedia"]);
    expect(decision).toMatchObject({ duplicates: 2, invalid: 1, overLimit: 1 });
    expect(decideImport(plan.rows, existing, null, false).create).toHaveLength(5);
  });

  it("imports its own export unchanged", () => {
    const headers: ExportHeaders = {
      company: "Perusahaan", role: "Posisi", status: "Status", location: "Lokasi", source: "Sumber", jobUrl: "Link lowongan",
      salaryMin: "Gaji min", salaryMax: "Gaji maks", appliedAt: "Tanggal lamar", cv: "CV", notes: "Catatan", addedOn: "Ditambahkan", updatedOn: "Terakhir diubah",
    };
    const csv = applicationsCsv(
      [
        {
          company: "Nusantara, Tbk", role: "Backend Engineer", status: "INTERVIEW", location: "Jakarta", source: "LinkedIn",
          jobUrl: "https://www.linkedin.com/jobs/view/1", salaryMin: 15_000_000, salaryMax: 22_000_000, appliedOn: "2026-11-01",
          cv: "CV Backend", notes: ["First", "Second"], addedOn: "2026-10-30", updatedOn: "2026-11-05",
        },
      ],
      headers,
    );
    const plan = readImport(csv);
    if (!plan.ok) throw new Error("expected a plan");
    expect(plan.columns.slice(-2)).toEqual([null, null]);
    const [row] = plan.rows;
    expect(row.ok && row.data).toEqual({
      company: "Nusantara, Tbk", role: "Backend Engineer", status: "INTERVIEW", location: "Jakarta", source: "LinkedIn",
      jobUrl: "https://www.linkedin.com/jobs/view/1", salaryMin: 15_000_000, salaryMax: 22_000_000,
      appliedAt: new Date("2026-11-01T00:00:00Z"), cv: "CV Backend", notes: "First\n\nSecond",
    });
  });
});
