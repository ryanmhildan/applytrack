// Recognizes where a job posting came from (LinkedIn, JobStreet, Indeed, …)
// from the free-text "source" field, falling back to the job URL's host.

export type JobSource =
  | { kind: "platform"; name: string; domain: string; color: string }
  | { kind: "referral"; name: string }
  | { kind: "website"; name: string }
  | { kind: "other"; name: string };

type Platform = { name: string; domain: string; color: string; match: string[] };

// `match` holds lowercase keywords looked for in the source text and the URL host.
// `color` tints the monogram shown if the logo image cannot load.
const PLATFORMS: Platform[] = [
  { name: "LinkedIn", domain: "linkedin.com", color: "#0a66c2", match: ["linkedin", "lnkd.in"] },
  { name: "JobStreet", domain: "jobstreet.co.id", color: "#0d3880", match: ["jobstreet", "job street"] },
  { name: "Indeed", domain: "indeed.com", color: "#003a9b", match: ["indeed"] },
  { name: "Glints", domain: "glints.com", color: "#017eb7", match: ["glints"] },
  { name: "Kalibrr", domain: "kalibrr.com", color: "#2a64e8", match: ["kalibrr"] },
  { name: "Glassdoor", domain: "glassdoor.com", color: "#0caa41", match: ["glassdoor"] },
  { name: "Dealls", domain: "dealls.com", color: "#1f2a44", match: ["dealls"] },
  { name: "KitaLulus", domain: "kitalulus.com", color: "#1e88e5", match: ["kitalulus", "kita lulus"] },
  { name: "Karir.com", domain: "karir.com", color: "#e53935", match: ["karir.com", "karirdotcom"] },
  { name: "TopKarir", domain: "topkarir.com", color: "#0b5cad", match: ["topkarir", "top karir"] },
  { name: "Loker.id", domain: "loker.id", color: "#f57c00", match: ["loker.id", "lokerid"] },
  { name: "Tech in Asia", domain: "techinasia.com", color: "#c8102e", match: ["techinasia", "tech in asia"] },
  { name: "Upwork", domain: "upwork.com", color: "#14a800", match: ["upwork"] },
  { name: "Wellfound", domain: "wellfound.com", color: "#111111", match: ["wellfound", "angellist", "angel.co"] },
  { name: "Remote OK", domain: "remoteok.com", color: "#ff4742", match: ["remoteok", "remote ok"] },
];

const REFERRAL = ["referral", "referensi", "rekomendasi", "teman", "kenalan", "orang dalam"];
const WEBSITE = ["website", "situs", "career page", "careers", "web perusahaan", "company site"];

function hostOf(url: string | null | undefined) {
  if (!url) return "";
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function detectJobSource(source: string | null | undefined, jobUrl?: string | null): JobSource | null {
  const text = source?.trim() ?? "";
  const lower = text.toLowerCase();
  const host = hostOf(jobUrl);

  const platform =
    PLATFORMS.find((p) => p.match.some((m) => lower.includes(m))) ??
    // Source left empty or generic: the job URL may still reveal the platform.
    PLATFORMS.find((p) => host && (host === p.domain || host.endsWith(`.${p.domain}`) || p.match.some((m) => host.includes(m))));
  if (platform) return { kind: "platform", name: platform.name, domain: platform.domain, color: platform.color };

  if (!text) return null;
  if (REFERRAL.some((k) => lower.includes(k))) return { kind: "referral", name: text };
  if (WEBSITE.some((k) => lower.includes(k))) return { kind: "website", name: text };
  return { kind: "other", name: text };
}

/** Every platform ApplyTrack recognizes, for the landing page logo wall. */
export const JOB_PLATFORMS = PLATFORMS.map(({ name, domain, color }) => ({ name, domain, color }));
