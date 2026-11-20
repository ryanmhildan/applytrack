// Wall-clock time in the user's own time zone. Pure (only Intl), unit-tested.
//
// The servers run in UTC and the database stores instants (UTC). Everything a
// user types or reads — interview times, "today", calendar days — is in their own
// IANA zone ("Asia/Makassar"), defaulting to Jakarta until one is known.

export const DEFAULT_TIME_ZONE = "Asia/Jakarta";

/** Indonesia's three zones, offered first in Settings, with their local names. */
export const INDONESIAN_ZONES = [
  { zone: "Asia/Jakarta", label: "WIB" },
  { zone: "Asia/Makassar", label: "WITA" },
  { zone: "Asia/Jayapura", label: "WIT" },
] as const;

/** Other Indonesian zone names that share an offset with the three above. */
const ALSO_WIB = new Set(["Asia/Pontianak"]);

/** A zone name Intl understands, e.g. "Europe/Amsterdam". */
export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 64 || !/^[A-Za-z][A-Za-z0-9_+\-/]*$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** The zone to use for a user: theirs when valid, otherwise Jakarta. */
export const zoneOf = (timeZone: string | null | undefined) => (isTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE);

const formatters = new Map<string, Intl.DateTimeFormat>();

function wallFormatter(timeZone: string) {
  let fmt = formatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(timeZone, fmt);
  }
  return fmt;
}

export type Wall = { year: number; month: number; day: number; hour: number; minute: number; second: number };

/** What a wall clock in the zone shows at this instant. */
export function wallTime(date: Date, timeZone: string): Wall {
  const parts = Object.fromEntries(wallFormatter(timeZone).formatToParts(date).map((p) => [p.type, Number(p.value)]));
  return { year: parts.year, month: parts.month, day: parts.day, hour: parts.hour % 24, minute: parts.minute, second: parts.second };
}

/** How far the zone is ahead of UTC at this instant, in milliseconds. */
export function zoneOffsetMs(date: Date, timeZone: string) {
  const w = wallTime(date, timeZone);
  return Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second) - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * The instant a wall clock in the zone shows this date and time.
 * Two passes settle daylight-saving changes; a time skipped by a spring-forward
 * lands an hour later, like calendar apps do.
 */
export function zonedInstant(timeZone: string, year: number, month: number, day: number, hour = 0, minute = 0, second = 0) {
  const asUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  let instant = asUtc - zoneOffsetMs(new Date(asUtc), timeZone);
  instant = asUtc - zoneOffsetMs(new Date(instant), timeZone);
  return new Date(instant);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Calendar date in the zone, "2026-11-20". */
export function dayKey(date: Date, timeZone: string = DEFAULT_TIME_ZONE) {
  const w = wallTime(date, timeZone);
  return `${w.year}-${pad(w.month)}-${pad(w.day)}`;
}

/** The instant the zone's current day started (00:00 there). */
export function dayStart(date: Date, timeZone: string = DEFAULT_TIME_ZONE) {
  const w = wallTime(date, timeZone);
  return zonedInstant(timeZone, w.year, w.month, w.day);
}

/** Whole days from `from`'s date to `to`'s date in the zone (0 = same day, 1 = the next). */
export function daysBetween(from: Date, to: Date, timeZone: string = DEFAULT_TIME_ZONE) {
  const a = wallTime(from, timeZone);
  const b = wallTime(to, timeZone);
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000);
}

/**
 * Reads a `<input type="datetime-local">` value ("2026-11-20T10:00") as wall time in the zone.
 * Values that already carry a zone ("…Z", "…+07:00") are taken as they are.
 * Returns undefined for anything that is not a valid date, so the form can say so.
 */
export function parseLocalDateTime(value: unknown, timeZone: string = DEFAULT_TIME_ZONE): Date | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value;
  if (typeof value !== "string" || !value.trim()) return undefined;
  const raw = value.trim();
  const local = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(raw);
  if (local) {
    const [year, month, day, hour, minute, second = 0] = local.slice(1).map((n) => Number(n ?? 0));
    if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) return undefined;
    // Reject dates like 31 February instead of rolling them into March.
    if (new Date(Date.UTC(year, month - 1, day)).getUTCDate() !== day) return undefined;
    return zonedInstant(timeZone, year, month, day, hour, minute, second);
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Short name shown next to times: WIB / WITA / WIT in Indonesia, else e.g. "GMT+8" or "CET". */
export function zoneLabel(timeZone: string, intl = "en-US", at = new Date()) {
  const indonesian = INDONESIAN_ZONES.find((z) => z.zone === timeZone);
  if (indonesian) return indonesian.label;
  if (ALSO_WIB.has(timeZone)) return "WIB";
  const name = new Intl.DateTimeFormat(intl, { timeZone, timeZoneName: "short" }).formatToParts(at).find((p) => p.type === "timeZoneName");
  return name?.value ?? timeZone;
}

/** "Asia/Makassar" → "Makassar", for lists. */
export const zoneCity = (timeZone: string) => (timeZone.split("/").at(-1) ?? timeZone).replaceAll("_", " ");

/** Every zone Intl knows, for the Settings picker (falls back to Indonesia's three). */
export function allTimeZones(): string[] {
  const supported = (Intl as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.("timeZone");
  return supported?.length ? supported : INDONESIAN_ZONES.map((z) => z.zone);
}

/** "GMT+8", "GMT-3:30", "GMT" at this instant. */
export function zoneOffsetLabel(timeZone: string, at = new Date()) {
  const minutes = Math.round(zoneOffsetMs(at, timeZone) / 60_000);
  if (minutes === 0) return "GMT";
  const sign = minutes > 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  return `GMT${sign}${Math.floor(abs / 60)}${abs % 60 ? `:${pad(abs % 60)}` : ""}`;
}

/**
 * Options for the Settings picker: Indonesia's three zones first ("WITA · Makassar (GMT+8)"),
 * then every other zone ordered by offset, then name ("Singapore · Asia (GMT+8)").
 * The user's own zone is always included, even if this runtime doesn't list it.
 */
export function zoneOptions(current: string, at = new Date()) {
  const indonesia = INDONESIAN_ZONES.map((z) => ({ zone: z.zone, label: `${z.label} · ${zoneCity(z.zone)} (${zoneOffsetLabel(z.zone, at)})` }));
  const skip = new Set<string>(INDONESIAN_ZONES.map((z) => z.zone));
  const zones = new Set(allTimeZones().filter((z) => !skip.has(z)));
  if (!skip.has(current) && isTimeZone(current)) zones.add(current);
  const others = [...zones]
    .map((zone) => ({ zone, offset: zoneOffsetMs(at, zone), region: zone.includes("/") ? zone.split("/")[0] : "" }))
    .sort((a, b) => a.offset - b.offset || a.zone.localeCompare(b.zone))
    .map(({ zone, region }) => ({
      zone,
      label: `${zoneCity(zone)}${region ? ` · ${region}` : ""} (${zoneOffsetLabel(zone, at)})`,
    }));
  return { indonesia, others };
}
