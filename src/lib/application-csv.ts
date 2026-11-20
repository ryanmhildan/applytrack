// Applications to and from CSV: column recognition, value cleanup and the export
// layout. Pure (no database or framework imports) so it is unit-tested directly;
// the same code builds the import preview in the browser and the import on the server.

import { STATUSES, STATUS_META, type Status } from "./domain";
import { parseCsv, toCsv } from "./csv";
import { parseSalaryText } from "./job-import";

export const IMPORT_MAX_BYTES = 512 * 1024;
export const IMPORT_MAX_ROWS = 1000;

export const IMPORT_FIELDS = [
  "company",
  "role",
  "status",
  "location",
  "source",
  "jobUrl",
  "salaryMin",
  "salaryMax",
  "salary",
  "appliedAt",
  "cv",
  "notes",
] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];

/** Header names people use, English and Indonesian, compared after normalizeHeader. */
const HEADER_NAMES: Record<ImportField, string[]> = {
  company: ["company", "companyname", "perusahaan", "namaperusahaan", "employer", "organization", "organisasi", "instansi"],
  role: ["role", "position", "posisi", "jobtitle", "title", "judul", "jabatan", "pekerjaan", "lowongan", "job"],
  status: ["status", "stage", "tahap", "progress", "hasil"],
  location: ["location", "lokasi", "city", "kota", "penempatan"],
  source: ["source", "sumber", "platform", "jobboard", "via", "channel"],
  jobUrl: ["joblink", "link", "url", "joburl", "jobposting", "linklowongan", "linkloker", "tautan"],
  salaryMin: ["salarymin", "minsalary", "minimumsalary", "gajimin", "gajiminimum", "gajiminimal"],
  salaryMax: ["salarymax", "maxsalary", "maximumsalary", "gajimax", "gajimaks", "gajimaksimum", "gajimaksimal"],
  salary: ["salary", "gaji", "salaryrange", "kisarangaji", "rentanggaji", "expectedsalary", "pay"],
  appliedAt: ["appliedon", "applied", "dateapplied", "applieddate", "applicationdate", "tanggallamar", "tanggalmelamar", "dilamarpada", "tanggaldaftar", "tanggalapply", "tanggal", "date"],
  cv: ["cv", "resume", "cvversion", "versicv", "cvyangdikirim"],
  notes: ["notes", "note", "catatan", "keterangan", "comments", "comment", "komentar"],
};

/** "Tanggal Lamar" → "tanggallamar", "Job URL" → "joburl". */
export function normalizeHeader(header: string) {
  return header
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** Which field each column holds (null = ignored). The first column wins when two match the same field. */
export function mapColumns(headers: string[]): (ImportField | null)[] {
  const taken = new Set<ImportField>();
  return headers.map((h) => {
    const key = normalizeHeader(h);
    const field = IMPORT_FIELDS.find((f) => !taken.has(f) && HEADER_NAMES[f].includes(key));
    if (!field) return null;
    taken.add(field);
    return field;
  });
}

const STATUS_WORDS: Record<Status, string[]> = {
  WISHLIST: ["wishlist", "saved", "bookmarked", "interested", "todo", "disimpan", "simpan", "tertarik", "ingin", "belumlamar", "belumdilamar", "rencana"],
  APPLIED: ["applied", "sent", "submitted", "apply", "dilamar", "melamar", "lamar", "terkirim", "dikirim", "sudahlamar", "sudahapply", "menunggu", "waiting", "pending"],
  INTERVIEW: ["interview", "interviewing", "wawancara", "screening", "hrinterview", "userinterview", "test", "tes", "psikotes", "technicaltest", "assessment", "tahapinterview"],
  OFFER: ["offer", "offered", "tawaran", "penawaran", "diterima", "accepted", "hired", "lolos"],
  REJECTED: ["rejected", "declined", "ditolak", "tolak", "gagal", "tidaklolos", "notselected", "ghosted", "failed"],
};

/** "Ditolak" → REJECTED, "HR Interview" → INTERVIEW. Null when the word isn't recognized. */
export function parseStatus(value: string): Status | null {
  const key = normalizeHeader(value);
  if (!key) return null;
  for (const status of STATUSES) {
    if (STATUS_WORDS[status].includes(key)) return status;
  }
  // Longer phrases ("Interview HR tahap 2"): the first status word found inside.
  for (const status of ["OFFER", "REJECTED", "INTERVIEW", "APPLIED", "WISHLIST"] as const) {
    if (STATUS_WORDS[status].some((w) => w.length >= 4 && key.includes(w))) return status;
  }
  return null;
}

/**
 * A calendar date as midnight UTC (what the date field of the form stores).
 * Accepts 2026-11-20, 20/11/2026, 20-11-2026, 20.11.2026 (day first, as in
 * Indonesia; month first only when the day can't be one), and Excel serial numbers.
 */
export function parseDate(value: string): Date | null {
  const text = value.trim();
  if (!text) return null;
  let year: number, month: number, day: number;
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/.exec(text))) {
    [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  } else if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})(?:\s.*)?$/.exec(text))) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    [day, month] = b > 12 && a <= 12 ? [b, a] : [a, b];
    year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
  } else if (/^\d{5}$/.test(text)) {
    // Excel stores dates as days since 30 Dec 1899.
    const date = new Date(Date.UTC(1899, 11, 30) + Number(text) * 86_400_000);
    return date.getUTCFullYear() >= 2000 && date.getUTCFullYear() <= 2100 ? date : null;
  } else return null;
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCDate() === day ? date : null;
}

/** Rupiah from a number cell ("15000000", "15.000.000", "15jt") or a range ("Rp 15-22 jt"). */
export function parseMoney(value: string): { min?: number; max?: number } | null {
  const text = value.trim();
  if (!text) return {};
  if (/^\d{1,3}([.,]\d{3})+$|^\d+$/.test(text)) {
    const n = Number(text.replace(/[.,]/g, ""));
    return n > 0 && n < 10_000_000_000 ? { min: n, max: n } : null;
  }
  // "15-22 jt" carries the unit only once: apply it to both ends.
  const unit = /\b(jt|juta|million|rb|ribu|k)\b\s*$/i.exec(text)?.[1];
  const spread = unit ? text.replace(/(\d[\d.,]*)\s*(?=[-–—]|to|s\/d|sampai)/gi, `$1 ${unit} `) : text;
  const { salaryMin, salaryMax } = parseSalaryText(/rp|idr|rupiah/i.test(spread) ? spread : `Rp ${spread}`);
  return salaryMin ? { min: salaryMin, max: salaryMax } : null;
}

const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export type ImportWarning = "status" | "date" | "url" | "salary" | "cv";
export type ImportProblem = "company" | "role" | "tooLong";

export type ImportedApplication = {
  company: string;
  role: string;
  status: Status;
  location?: string;
  source?: string;
  jobUrl?: string;
  salaryMin?: number;
  salaryMax?: number;
  appliedAt?: Date;
  /** CV name as written; matched to the user's CVs by name. */
  cv?: string;
  notes?: string;
};

export type ImportRow =
  /** `line` is the 1-based line in the file (the header is line 1). */
  | { line: number; ok: true; data: ImportedApplication; warnings: ImportWarning[] }
  | { line: number; ok: false; problems: ImportProblem[]; company: string; role: string };

const LIMITS = { company: 100, role: 100, location: 100, source: 60, jobUrl: 2000, cv: 60, notes: 2000 };

/** Cleans one data row. Unreadable optional values are dropped with a warning; missing company or role skip the row. */
export function readRow(fields: string[], columns: (ImportField | null)[], line: number): ImportRow {
  const raw: Partial<Record<ImportField, string>> = {};
  columns.forEach((field, i) => {
    if (!field) return;
    const value = fields[i] ?? "";
    // Notes keep their line breaks; everything else is one line.
    raw[field] = field === "notes" ? value.replace(/\r\n?/g, "\n").trim() : value.replace(/\s+/g, " ").trim();
  });
  const company = raw.company ?? "";
  const role = raw.role ?? "";

  const problems: ImportProblem[] = [];
  if (!company) problems.push("company");
  if (!role) problems.push("role");
  for (const key of ["company", "role", "location", "source", "cv", "notes"] as const) {
    if ((raw[key]?.length ?? 0) > LIMITS[key]) problems.push("tooLong");
  }
  if (problems.length) return { line, ok: false, problems: [...new Set(problems)], company, role };

  const warnings: ImportWarning[] = [];
  const appliedAt = raw.appliedAt ? parseDate(raw.appliedAt) : null;
  if (raw.appliedAt && !appliedAt) warnings.push("date");

  let status = raw.status ? parseStatus(raw.status) : null;
  if (raw.status && !status) warnings.push("status");
  // No (readable) status: a dated row was sent, an undated one is still a wish.
  status ??= appliedAt ? "APPLIED" : "WISHLIST";

  const jobUrl = raw.jobUrl && raw.jobUrl.length <= LIMITS.jobUrl && isHttpUrl(raw.jobUrl) ? raw.jobUrl : undefined;
  if (raw.jobUrl && !jobUrl) warnings.push("url");

  // Separate min/max columns win; a single "salary" column may hold one amount or a range.
  const min = parseMoney(raw.salaryMin ?? "");
  const max = parseMoney(raw.salaryMax ?? "");
  const range = parseMoney(raw.salary ?? "");
  if (min === null || max === null || range === null) warnings.push("salary");
  let salaryMin = min?.min ?? range?.min;
  let salaryMax = max?.max ?? (range?.max !== range?.min ? range?.max : undefined);
  if (salaryMin !== undefined && salaryMax !== undefined && salaryMax < salaryMin) [salaryMin, salaryMax] = [salaryMax, salaryMin];

  return {
    line,
    ok: true,
    warnings: [...new Set(warnings)],
    data: {
      company,
      role,
      status,
      location: raw.location || undefined,
      source: raw.source || undefined,
      jobUrl,
      salaryMin,
      salaryMax,
      appliedAt: appliedAt ?? undefined,
      cv: raw.cv || undefined,
      notes: raw.notes || undefined,
    },
  };
}

export type ImportPlan =
  | { ok: false; error: "empty" | "noHeader" | "missingColumns" | "tooManyRows"; missing?: ("company" | "role")[] }
  | {
      ok: true;
      headers: string[];
      columns: (ImportField | null)[];
      rows: ImportRow[];
    };

/** Reads a whole file: recognizes the columns and cleans every row. */
export function readImport(text: string): ImportPlan {
  const table = parseCsv(text).filter((r) => r.some((f) => f.trim()));
  if (!table.length) return { ok: false, error: "empty" };
  const [headers, ...body] = table;
  const columns = mapColumns(headers);
  if (!columns.some(Boolean)) return { ok: false, error: "noHeader" };
  const missing = (["company", "role"] as const).filter((f) => !columns.includes(f));
  if (missing.length) return { ok: false, error: "missingColumns", missing };
  if (body.length > IMPORT_MAX_ROWS) return { ok: false, error: "tooManyRows" };
  return { ok: true, headers, columns, rows: body.map((fields, i) => readRow(fields, columns, i + 2)) };
}

/** Matching key for "already in ApplyTrack": company + role, ignoring case and spacing. */
export const duplicateKey = (company: string, role: string) => `${normalizeHeader(company)}|${normalizeHeader(role)}`;

export type ImportOutcome = "create" | "duplicate" | "invalid" | "overLimit";

export type ImportDecision = {
  /** Rows that will be created, in file order. */
  create: Extract<ImportRow, { ok: true }>[];
  duplicates: number;
  invalid: number;
  /** Valid rows left out because the plan is full. */
  overLimit: number;
  /** What happens to each row, by line number. */
  outcome: Map<number, ImportOutcome>;
};

/**
 * What an import will do: skip invalid rows, rows already in the account (or
 * earlier in the file) when `skipDuplicates`, and anything past the plan's room.
 */
export function decideImport(rows: ImportRow[], existingKeys: Set<string>, room: number | null, skipDuplicates: boolean): ImportDecision {
  const seen = new Set(existingKeys);
  const decision: ImportDecision = { create: [], duplicates: 0, invalid: 0, overLimit: 0, outcome: new Map() };
  for (const row of rows) {
    if (!row.ok) {
      decision.invalid++;
      decision.outcome.set(row.line, "invalid");
      continue;
    }
    const key = duplicateKey(row.data.company, row.data.role);
    if (skipDuplicates && seen.has(key)) {
      decision.duplicates++;
      decision.outcome.set(row.line, "duplicate");
      continue;
    }
    seen.add(key);
    if (room !== null && decision.create.length >= room) {
      decision.overLimit++;
      decision.outcome.set(row.line, "overLimit");
    } else {
      decision.create.push(row);
      decision.outcome.set(row.line, "create");
    }
  }
  return decision;
}

// ---------- export

export type ExportApplication = {
  company: string;
  role: string;
  status: Status;
  location: string | null;
  source: string | null;
  jobUrl: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  /** Calendar dates, already in the user's zone ("2026-11-20"). */
  appliedOn: string | null;
  cv: string | null;
  notes: string[];
  addedOn: string;
  updatedOn: string;
};

export type ExportHeaders = Record<
  "company" | "role" | "status" | "location" | "source" | "jobUrl" | "salaryMin" | "salaryMax" | "appliedAt" | "cv" | "notes" | "addedOn" | "updatedOn",
  string
>;

/** The export file. Its headers are in the user's language, and it imports back unchanged. */
export function applicationsCsv(apps: ExportApplication[], headers: ExportHeaders) {
  return toCsv([
    [headers.company, headers.role, headers.status, headers.location, headers.source, headers.jobUrl, headers.salaryMin, headers.salaryMax, headers.appliedAt, headers.cv, headers.notes, headers.addedOn, headers.updatedOn],
    ...apps.map((a) => [
      a.company,
      a.role,
      STATUS_META[a.status].label,
      a.location,
      a.source,
      a.jobUrl,
      a.salaryMin,
      a.salaryMax,
      a.appliedOn,
      a.cv,
      a.notes.join("\n\n"),
      a.addedOn,
      a.updatedOn,
    ]),
  ]);
}
