// Turns a job posting page into application fields. Pure: no network or
// framework imports, so it is unit-tested on saved pages (job-fetch.ts fetches).
//
// Order of trust: schema.org JobPosting JSON-LD (LinkedIn, Glints, Indeed, …),
// then the page's og:title / <title> ("Role at Company", "Lowongan Role di Company").

import { detectJobSource } from "./job-sources";
import { JOB_DESCRIPTION_MAX } from "./cover-letter";

export type ImportedJob = {
  company?: string;
  role?: string;
  location?: string;
  source?: string;
  jobUrl: string;
  salaryMin?: number;
  salaryMax?: number;
  /** The job ad's text, kept for writing the cover letter. */
  description?: string;
};

// Field limits from the application schema in validation.ts.
const MAX = { company: 100, role: 100, location: 100, source: 60 } as const;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Decodes HTML entities; some sites put them inside JSON-LD strings too. */
export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return undefined;
  // Decode twice: LinkedIn double-encodes ("&amp;amp;").
  const text = decodeEntities(decodeEntities(value))
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\s,·|–—-]+$/, "")
    .trim();
  return text ? text.slice(0, max).trim() : undefined;
}

/**
 * A job ad as plain text: paragraphs and list items keep their own lines ("- " for items),
 * tags and entities are gone, and it is cut to what a cover letter prompt takes.
 * Undefined when too little is left to be a real description.
 */
export function descriptionText(raw: unknown, { html = true }: { html?: boolean } = {}) {
  if (typeof raw !== "string") return undefined;
  // Decode first: some sites put the HTML itself entity-encoded inside the JSON-LD string.
  // Plain pasted text keeps its "<" and ">" ("pengalaman >2 tahun").
  const text = (
    html
      ? decodeEntities(decodeEntities(raw))
          .replace(/<\s*li\b[^>]*>/gi, "\n- ")
          .replace(/<\s*br\s*\/?>/gi, "\n")
          .replace(/<\/\s*(p|div|ul|ol|li|h[1-6]|section|tr)\s*>/gi, "\n")
          .replace(/<[^>]*>/g, " ")
      : raw
  )
    .split("\n")
    .map((line) => line.replace(/[ \t ]+/g, " ").trim())
    .filter((line) => line && line !== "-")
    .join("\n")
    .slice(0, JOB_DESCRIPTION_MAX)
    .trim();
  return text.length >= DESCRIPTION_MIN ? text : undefined;
}

/** Shorter than this, it is a teaser or a leftover label, not the job ad. */
const DESCRIPTION_MIN = 80;

// ---------- JSON-LD

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasType(node: Json, type: string) {
  const t = node["@type"];
  return t === type || (Array.isArray(t) && t.includes(type));
}

/** Every object in the page's JSON-LD blocks, flattening arrays and @graph. */
function jsonLdNodes(html: string): Json[] {
  const nodes: Json[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (isObject(value)) {
      nodes.push(value);
      if (value["@graph"]) visit(value["@graph"]);
    }
  };
  const blocks = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, body] of blocks) {
    try {
      visit(JSON.parse(body.trim()));
    } catch {
      // One malformed block shouldn't hide the others.
    }
  }
  return nodes;
}

function nameOf(value: unknown) {
  if (typeof value === "string") return value;
  if (isObject(value) && typeof value.name === "string") return value.name;
  return undefined;
}

function locationOf(posting: Json) {
  const remote = [posting.jobLocationType].flat().some((t) => typeof t === "string" && /telecommute|remote/i.test(t));
  const place = [posting.jobLocation].flat().find(isObject);
  const address = place?.address;
  let where: string | undefined;
  if (typeof address === "string") where = address;
  else if (isObject(address)) {
    const city = typeof address.addressLocality === "string" ? address.addressLocality.trim() : "";
    const region = typeof address.addressRegion === "string" ? address.addressRegion.trim() : "";
    // "Jakarta Barat, DKI Jakarta" but not "Bandung, Bandung".
    where = [city, region && !city.toLowerCase().includes(region.toLowerCase()) ? region : ""].filter(Boolean).join(", ");
  }
  if (remote) return where ? `${where} · Remote` : "Remote";
  return where || undefined;
}

const PER_MONTH: Record<string, number> = { MONTH: 1, YEAR: 1 / 12, WEEK: 52 / 12, DAY: 22 };

/** Monthly rupiah range; other currencies and hourly pay are left for the user. */
function salaryOf(posting: Json): { salaryMin?: number; salaryMax?: number } {
  const salary = posting.baseSalary;
  if (!isObject(salary)) return {};
  const value = isObject(salary.value) ? salary.value : salary;
  const currency = String(salary.currency ?? value.currency ?? "").toUpperCase();
  if (currency !== "IDR") return {};
  const factor = PER_MONTH[String(value.unitText ?? "MONTH").toUpperCase()];
  if (!factor) return {};
  const amount = (raw: unknown) => {
    const n = typeof raw === "string" ? Number(raw.replace(/[^\d.]/g, "")) : typeof raw === "number" ? raw : NaN;
    return Number.isFinite(n) && n > 0 ? Math.round((n * factor) / 1000) * 1000 : undefined;
  };
  const single = amount(value.value);
  const min = amount(value.minValue) ?? single;
  const max = amount(value.maxValue) ?? single;
  if (min && max && max < min) return { salaryMin: max, salaryMax: min };
  return { salaryMin: min, salaryMax: max };
}

function fromJsonLd(html: string): Partial<ImportedJob> {
  const posting = jsonLdNodes(html).find((n) => hasType(n, "JobPosting"));
  if (!posting) return {};
  return {
    role: clean(posting.title, MAX.role),
    company: clean(nameOf(posting.hiringOrganization), MAX.company),
    location: clean(locationOf(posting), MAX.location),
    description: descriptionText(posting.description),
    ...salaryOf(posting),
  };
}

// ---------- page title fallback

function metaContent(html: string, key: string) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = tag.match(/\b(?:property|name)=["']([^"']+)["']/i)?.[1];
    if (name?.toLowerCase() === key) return tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
  }
  return undefined;
}

/** Reads "Role at Company", "Lowongan Role di Company" and "Role di Company — City | Site" titles. */
export function parseTitle(rawTitle: string): Partial<ImportedJob> {
  let title = decodeEntities(decodeEntities(rawTitle)).replace(/\s+/g, " ").trim();
  title = title.replace(/\s+[|•]\s+[^|•]+$/, ""); // " | LinkedIn Jobs", " | Glints"
  title = title.replace(/^(?:lowongan(?: kerja)?|loker|job opening:?)\s+/i, "");
  title = title.replace(/\s+job openings?\s+(?=at\s)/i, " ");

  let location: string | undefined;
  const dash = title.match(/^(.*\S)\s+[—–]\s+(.+)$/);
  if (dash) [, title, location] = dash;

  const match = title.match(/^(.+?)\s+(?:at|di|@)\s+(.+)$/i);
  if (!match) return {};
  return {
    role: clean(match[1], MAX.role),
    company: clean(match[2], MAX.company),
    location: clean(location?.replace(/,\s*(Indonesia|ID)$/i, ""), MAX.location),
  };
}

function fromTitle(html: string): Partial<ImportedJob> {
  const og = metaContent(html, "og:title");
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  for (const candidate of [og, title]) {
    const parsed = candidate ? parseTitle(candidate) : {};
    if (parsed.role && parsed.company) return parsed;
  }
  return {};
}

// ---------- entry point

/** The platform name for known job boards, otherwise the bare host name. */
export function sourceFor(url: string) {
  const detected = detectJobSource(null, url);
  if (detected?.kind === "platform") return detected.name;
  try {
    return new URL(url).hostname.replace(/^www\./, "").slice(0, MAX.source);
  } catch {
    return undefined;
  }
}

export function parseJobPage(html: string, url: string): ImportedJob {
  const ld = fromJsonLd(html);
  const titled = fromTitle(html);
  const pick = <K extends keyof ImportedJob>(key: K) => ld[key] ?? titled[key];
  const job: ImportedJob = { jobUrl: url, source: sourceFor(url) };
  for (const key of ["company", "role", "location", "salaryMin", "salaryMax", "description"] as const) {
    const value = pick(key);
    if (value !== undefined) (job as Record<string, unknown>)[key] = value;
  }
  return job;
}

/** True when the page gave at least the role or the company. */
export function foundAnything(job: ImportedJob) {
  return Boolean(job.role || job.company);
}

// ---------- bookmarklet

/**
 * Monthly rupiah range from salary text as job boards show it:
 * "Rp 8.000.000 – Rp 10.000.000 per month", "IDR 5jt - 7jt / bulan", "Rp 120 juta per tahun".
 */
export function parseSalaryText(text: string): { salaryMin?: number; salaryMax?: number } {
  const lower = text.toLowerCase();
  if (!/\brp|idr|rupiah/.test(lower)) return {};
  if (/\b(jam|hour|hari|day|minggu|week)\b/.test(lower)) return {};
  const perYear = /\b(tahun|year|annum|annual)/.test(lower);
  const amounts = [...lower.matchAll(/(\d[\d.,]*)\s*(jt|juta|million|m\b|rb|ribu|k\b)?/g)]
    .map(([, digits, unit]) => {
      // Rupiah uses "." for thousands; a "," is a decimal only with a short unit ("7,5 jt").
      const n = unit ? Number(digits.replace(/\./g, "").replace(",", ".")) : Number(digits.replace(/[.,]/g, ""));
      const scale = !unit ? 1 : /^(jt|juta|million|m)$/.test(unit) ? 1_000_000 : 1_000;
      return n * scale;
    })
    .filter((n) => Number.isFinite(n) && n >= 100_000)
    .map((n) => Math.round((perYear ? n / 12 : n) / 1000) * 1000);
  if (!amounts.length) return {};
  return { salaryMin: Math.min(...amounts), salaryMax: Math.max(...amounts) };
}

export type BookmarkletData = {
  url?: string;
  title?: string;
  /** JobPosting JSON-LD found on the page, without its description. */
  ld?: string;
  role?: string;
  company?: string;
  location?: string;
  salary?: string;
};

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Application fields from what the bookmarklet read on the page the user has open.
 * Structured data wins, then the page's own labels, then its title. Null without a valid link.
 */
export function jobFromBookmarklet(data: BookmarkletData): ImportedJob | null {
  let url: URL;
  try {
    url = new URL(data.url ?? "");
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  // Reuse the page parser on a tiny page made of the parts the bookmarklet sent.
  const html =
    (data.ld ? `<script type="application/ld+json">${data.ld.replace(/</g, "\\u003c")}</script>` : "") +
    (data.title ? `<title>${escapeHtml(data.title)}</title>` : "");
  const job = parseJobPage(html, url.href);

  job.role ??= clean(data.role, MAX.role);
  job.company ??= clean(data.company, MAX.company);
  job.location ??= clean(data.location, MAX.location);
  if (job.salaryMin === undefined && job.salaryMax === undefined && data.salary) {
    Object.assign(job, parseSalaryText(data.salary));
  }
  return job;
}

// ---------- pasted page text

const POSTED = /^(diposting|posted|dipasang)\b/i;
const WORK_TYPE = /^(full ?time|part ?time|penuh waktu|paruh waktu|contract\/temp|kontrak(\/temporer)?|casual\/vacation|kasual\/liburan|internship|magang|freelance)$/i;
const SALARY_LINE = /\b(rp|idr)\b|gaji|salary/i;
const COMPANY_EXTRAS = /^(lihat semua lowongan( kerja)?|view all jobs|\d(?:[.,]\d)?|\d[\d.,]*\s*(ulasan|reviews?))$/i;
/** Buttons between the header and the ad itself. */
const AD_ACTIONS = /^(quick apply|apply|apply now|save|lamar cepat|lamaran cepat|lamar|lamar sekarang|daftar|simpan)$/i;
/** Where the ad ends and the rest of the page (questions, warnings, company profile) begins. */
const AD_END =
  /^(employer questions|pertanyaan (dari )?(perusahaan|pemberi kerja)|report this job( ad(vert)?)?|laporkan (iklan )?lowongan( (kerja|ini))?|be careful|berhati-hatilah|company profile|profil perusahaan|what can i earn|more jobs|lowongan (kerja )?lainnya)\b/i;

/** The ad's own text, from the lines under "Posted …" up to where the page moves on to something else. */
function adFromLines(lines: string[]) {
  let start = 0;
  while (start < lines.length && AD_ACTIONS.test(lines[start])) start++;
  const end = lines.findIndex((line, i) => i >= start && AD_END.test(line));
  return descriptionText(lines.slice(start, end === -1 ? undefined : end).join("\n"), { html: false });
}

/**
 * Application fields from a whole job page the user copied (Ctrl+A, Ctrl+C) and pasted.
 * Reads JobStreet's header block, which sits right above "Diposting … / Posted …":
 * role, company, [rating], [view all jobs], location, category, work type, [salary].
 * The ad itself follows, and is kept as the description. Null when the text doesn't look like that.
 */
export function jobFromPastedText(text: string): Omit<ImportedJob, "jobUrl"> | null {
  const all = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const lines = all.slice(0, 80);
  const posted = lines.findIndex((line) => POSTED.test(line));
  if (posted < 3) return null;

  let i = posted - 1;
  let salary: { salaryMin?: number; salaryMax?: number } = {};
  if (SALARY_LINE.test(lines[i])) salary = parseSalaryText(lines[i--]);
  if (WORK_TYPE.test(lines[i])) i--;
  if (/\(.+\)$/.test(lines[i])) i--; // "Manajemen Brand (Pemasaran & Komunikasi)"
  const location = lines[i--];
  while (i >= 0 && COMPANY_EXTRAS.test(lines[i])) i--;
  const company = lines[i--];
  const role = lines[i];
  if (!location || !company || !role) return null;

  const head = lines.slice(0, Math.max(posted, 1)).join(" ");
  const job: Omit<ImportedJob, "jobUrl"> = {
    role: clean(role, MAX.role),
    company: clean(company, MAX.company),
    location: clean(location, MAX.location),
    source: /jobstreet/i.test(head) ? sourceFor("https://www.jobstreet.co.id/") : undefined,
    description: adFromLines(all.slice(posted + 1)),
    ...salary,
  };
  return job.role && job.company ? job : null;
}
