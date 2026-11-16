// Account plans. Limits and prices live here only, so changing the offer is a
// one-file edit. Kept free of Prisma/Next imports so it can be unit-tested.

export const PLANS = ["FREE", "PLUS", "PRO"] as const;
export type PlanId = (typeof PLANS)[number];

export type PlanInfo = {
  label: string;
  /** Monthly price in rupiah; 0 = free. */
  price: number;
  /** Maximum applications an account can hold; null = unlimited. */
  maxApplications: number | null;
  tagline: string;
  perks: string[];
};

export const PLAN_INFO: Record<PlanId, PlanInfo> = {
  FREE: {
    label: "Free",
    price: 0,
    maxApplications: 30,
    tagline: "Untuk mulai merapikan lamaran.",
    perks: ["Hingga 30 lamaran", "Board Kanban & timeline", "Dashboard & pengingat follow-up"],
  },
  PLUS: {
    label: "Plus",
    price: 29_000,
    maxApplications: 200,
    tagline: "Untuk pencari kerja yang aktif melamar.",
    perks: ["Hingga 200 lamaran", "Semua fitur Free", "Badge Plus di profil"],
  },
  PRO: {
    label: "Pro",
    price: 59_000,
    maxApplications: null,
    tagline: "Tanpa batas, untuk pencarian intensif.",
    perks: ["Lamaran tanpa batas", "Semua fitur Plus", "Badge Pro di profil"],
  },
};

export function isPlan(value: unknown): value is PlanId {
  return typeof value === "string" && (PLANS as readonly string[]).includes(value);
}

/** True while the account may add another application. */
export function canAddApplication(plan: PlanId, currentCount: number) {
  const max = PLAN_INFO[plan].maxApplications;
  return max === null || currentCount < max;
}

/** 0–1 share of the plan's application quota in use (0 for unlimited plans). */
export function quotaUsage(plan: PlanId, currentCount: number) {
  const max = PLAN_INFO[plan].maxApplications;
  return max === null ? 0 : Math.min(1, currentCount / max);
}

/** No payment provider yet: plans can only be switched freely in development. */
export const PLAN_SWITCH_ENABLED = process.env.NODE_ENV !== "production";

export const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
