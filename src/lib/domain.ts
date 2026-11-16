// Pure business logic for job applications. No database or framework imports,
// so everything here is unit-tested directly (see domain.test.ts).

export const STATUSES = ["WISHLIST", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_META: Record<Status, { label: string; dot: string; badge: string }> = {
  // Colors are the status-* tokens in src/app/globals.css.
  WISHLIST: { label: "Wishlist", dot: "bg-status-wishlist", badge: "bg-status-wishlist-soft text-status-wishlist-ink" },
  APPLIED: { label: "Applied", dot: "bg-status-applied", badge: "bg-status-applied-soft text-status-applied-ink" },
  INTERVIEW: { label: "Interview", dot: "bg-status-interview", badge: "bg-status-interview-soft text-status-interview-ink" },
  OFFER: { label: "Offer", dot: "bg-status-offer", badge: "bg-status-offer-soft text-status-offer-ink" },
  REJECTED: { label: "Rejected", dot: "bg-status-rejected", badge: "bg-status-rejected-soft text-status-rejected-ink" },
};

export function isStatus(value: unknown): value is Status {
  return typeof value === "string" && (STATUSES as readonly string[]).includes(value);
}

/** Default days without progress before an APPLIED application deserves a follow-up (changeable in Settings). */
export const FOLLOW_UP_AFTER_DAYS = 14;
export const FOLLOW_UP_DAYS_RANGE = { min: 3, max: 60 } as const;
const DAY_MS = 24 * 60 * 60 * 1000;

type StatLike = {
  status: Status;
  appliedAt: Date | null;
  updatedAt: Date;
};

export function needsFollowUp(app: StatLike, now = new Date(), afterDays = FOLLOW_UP_AFTER_DAYS) {
  if (app.status !== "APPLIED") return false;
  const since = app.updatedAt.getTime();
  return now.getTime() - since >= afterDays * DAY_MS;
}

export type Stats = {
  total: number;
  byStatus: Record<Status, number>;
  submitted: number;
  responseRate: number;
  interviewRate: number;
  offerRate: number;
  weekly: { weekStart: Date; count: number }[];
};

function ratio(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

/** Monday 00:00 (local time) of the week containing `date`. */
export function startOfWeek(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - offset);
  return d;
}

export function computeStats(apps: StatLike[], now = new Date(), weeks = 8): Stats {
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  for (const app of apps) byStatus[app.status]++;

  // Everything past the wishlist has actually been sent to a company.
  const submitted = apps.length - byStatus.WISHLIST;
  const responded = byStatus.INTERVIEW + byStatus.OFFER + byStatus.REJECTED;
  const interviewed = byStatus.INTERVIEW + byStatus.OFFER;

  const thisWeek = startOfWeek(now);
  const weekly = Array.from({ length: weeks }, (_, i) => {
    const weekStart = new Date(thisWeek);
    weekStart.setDate(weekStart.getDate() - (weeks - 1 - i) * 7);
    return { weekStart, count: 0 };
  });
  for (const app of apps) {
    if (!app.appliedAt) continue;
    const ws = startOfWeek(app.appliedAt).getTime();
    const bucket = weekly.find((w) => w.weekStart.getTime() === ws);
    if (bucket) bucket.count++;
  }

  return {
    total: apps.length,
    byStatus,
    submitted,
    responseRate: ratio(responded, submitted),
    interviewRate: ratio(interviewed, submitted),
    offerRate: ratio(byStatus.OFFER, submitted),
    weekly,
  };
}

export type Card = { id: string; status: Status; position: number };

/**
 * Moves a card to `toStatus` at `toIndex` and returns every card whose
 * status or position changed. Used for the optimistic UI on the board and
 * by the server action, so both sides agree on the final order.
 */
export function moveCard(cards: Card[], cardId: string, toStatus: Status, toIndex: number): Card[] {
  const moving = cards.find((c) => c.id === cardId);
  if (!moving) throw new Error(`Card ${cardId} not found`);

  const column = (status: Status) =>
    cards
      .filter((c) => c.status === status && c.id !== cardId)
      .sort((a, b) => a.position - b.position);

  const target = column(toStatus);
  const index = Math.max(0, Math.min(toIndex, target.length));
  target.splice(index, 0, { ...moving, status: toStatus });

  const next = new Map<string, Card>();
  target.forEach((c, i) => next.set(c.id, { ...c, position: i }));
  if (moving.status !== toStatus) {
    column(moving.status).forEach((c, i) => next.set(c.id, { ...c, position: i }));
  }

  const original = new Map(cards.map((c) => [c.id, c]));
  return [...next.values()].filter((c) => {
    const before = original.get(c.id)!;
    return before.status !== c.status || before.position !== c.position;
  });
}

export function formatSalary(min: number | null, max: number | null) {
  const fmt = (n: number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `≥ ${fmt(min)}`;
  if (max) return `≤ ${fmt(max)}`;
  return null;
}
