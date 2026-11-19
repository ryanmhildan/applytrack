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
  /** Maximum CV versions an account can keep; null = unlimited. */
  maxResumes: number | null;
};
// Taglines and perks are UI text: see `plans.info` in src/i18n/dictionaries.

export const PLAN_INFO: Record<PlanId, PlanInfo> = {
  FREE: {
    label: "Free",
    price: 0,
    maxApplications: 30,
    maxResumes: 2,
  },
  PLUS: {
    label: "Plus",
    price: 29_000,
    maxApplications: 200,
    maxResumes: 10,
  },
  PRO: {
    label: "Pro",
    price: 59_000,
    maxApplications: null,
    maxResumes: null,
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

/** True while the account may upload another CV version. */
export function canAddResume(plan: PlanId, currentCount: number) {
  const max = PLAN_INFO[plan].maxResumes;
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

/** Discount for paying a year up front, shown on the pricing page. */
export const YEARLY_DISCOUNT = 0.2;

/** Monthly price when billed yearly, rounded to whole thousands of rupiah. */
export function yearlyMonthlyPrice(plan: PlanId) {
  return Math.round((PLAN_INFO[plan].price * (1 - YEARLY_DISCOUNT)) / 1000) * 1000;
}
