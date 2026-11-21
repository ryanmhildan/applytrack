// The dashboard's activity heatmap: one square per day for the last few months,
// like a contribution calendar. Weeks start on Monday, the same as the interview calendar.
// Kept free of Prisma/Next imports so it can be unit-tested.
import { dayKey, wallTime } from "./time-zone";

/** About four months, ending with the week in progress: a job search rarely runs longer. */
export const HEATMAP_WEEKS = 18;

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export type HeatDay = {
  /** Calendar date in the user's zone, "2026-11-20". */
  date: string;
  count: number;
  level: HeatLevel;
  /** Later this week: drawn as an empty slot, not as a quiet day. */
  future: boolean;
};

export type Heatmap = {
  /** Columns of seven days, Monday first; the last column holds today. */
  weeks: HeatDay[][];
  total: number;
  activeDays: number;
  /** Most consecutive days with any activity. */
  longestStreak: number;
};

const DAY_MS = 86_400_000;
const keyOf = (utcMs: number) => new Date(utcMs).toISOString().slice(0, 10);

/** Level 1–4 relative to the busiest day, so a quiet year still shows its peaks. */
export function heatLevel(count: number, max: number): HeatLevel {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / max) * 4))) as HeatLevel;
}

/** The first instant the heatmap covers, generously: callers filter anything older by date. */
export function heatmapSince(now: Date, weeks = HEATMAP_WEEKS) {
  return new Date(now.getTime() - (weeks * 7 + 1) * DAY_MS);
}

export function buildHeatmap(moments: Date[], now: Date, timeZone: string, weeks = HEATMAP_WEEKS): Heatmap {
  const today = wallTime(now, timeZone);
  const todayMs = Date.UTC(today.year, today.month - 1, today.day);
  // getUTCDay: Sunday = 0. Shift so Monday = 0.
  const weekday = (new Date(todayMs).getUTCDay() + 6) % 7;
  const startMs = todayMs - (weekday + (weeks - 1) * 7) * DAY_MS;
  const todayKey = keyOf(todayMs);

  const counts = new Map<string, number>();
  for (const moment of moments) {
    const key = dayKey(moment, timeZone);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const days = Array.from({ length: weeks * 7 }, (_, i) => {
    const date = keyOf(startMs + i * DAY_MS);
    const future = date > todayKey;
    return { date, count: future ? 0 : (counts.get(date) ?? 0), future };
  });
  const max = Math.max(0, ...days.map((d) => d.count));

  let total = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let run = 0;
  for (const day of days) {
    total += day.count;
    if (day.count > 0) {
      activeDays += 1;
      run += 1;
      longestStreak = Math.max(longestStreak, run);
    } else {
      run = 0;
    }
  }

  const withLevels: HeatDay[] = days.map((d) => ({ ...d, level: heatLevel(d.count, max) }));
  return {
    weeks: Array.from({ length: weeks }, (_, w) => withLevels.slice(w * 7, w * 7 + 7)),
    total,
    activeDays,
    longestStreak,
  };
}
