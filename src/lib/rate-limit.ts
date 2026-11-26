// Brute-force protection for sign-in. The policy is pure (unit-tested); the
// counters live in the LoginThrottle table so they survive restarts and are
// shared across server instances.

export type ThrottleRule = {
  /** Failures allowed inside one window before locking. */
  maxFailures: number;
  windowMs: number;
  lockMs: number;
};

export type ThrottleState = {
  failures: number;
  windowStart: Date;
  lockedUntil: Date | null;
};

const MINUTE = 60_000;

/** Per account: 5 wrong passwords in 15 minutes locks that email for 15 minutes. */
export const EMAIL_RULE: ThrottleRule = { maxFailures: 5, windowMs: 15 * MINUTE, lockMs: 15 * MINUTE };
/** Per network address: 20 failures in 15 minutes, against password spraying across many emails. */
export const IP_RULE: ThrottleRule = { maxFailures: 20, windowMs: 15 * MINUTE, lockMs: 15 * MINUTE };

/** Per account: 30 link imports in 10 minutes, so the server can't be used as a fetching proxy. */
export const IMPORT_RULE: ThrottleRule = { maxFailures: 30, windowMs: 10 * MINUTE, lockMs: 10 * MINUTE };

/** Per account: 15 AI cover letters an hour, so one account can't use up the shared Gemini quota. */
export const COVER_LETTER_RULE: ThrottleRule = { maxFailures: 15, windowMs: 60 * MINUTE, lockMs: 60 * MINUTE };

/** Per email: 3 password reset emails in 15 minutes, so nobody's inbox can be flooded through the form. */
export const RESET_EMAIL_RULE: ThrottleRule = { maxFailures: 3, windowMs: 15 * MINUTE, lockMs: 15 * MINUTE };
/** Per network address: 10 reset requests in 15 minutes, across any emails. */
export const RESET_IP_RULE: ThrottleRule = { maxFailures: 10, windowMs: 15 * MINUTE, lockMs: 15 * MINUTE };

/** Milliseconds until the lock lifts, or 0 when sign-in is allowed. */
export function lockRemaining(state: ThrottleState | null, now: Date): number {
  if (!state?.lockedUntil) return 0;
  return Math.max(0, state.lockedUntil.getTime() - now.getTime());
}

/** Counter after one more failure: starts a new window when the old one expired, locks at the limit. */
export function recordFailure(state: ThrottleState | null, rule: ThrottleRule, now: Date): ThrottleState {
  const windowOpen = state && now.getTime() - state.windowStart.getTime() < rule.windowMs && !lockExpired(state, now);
  const failures = windowOpen ? state.failures + 1 : 1;
  const windowStart = windowOpen ? state.windowStart : now;
  const lockedUntil = failures >= rule.maxFailures ? new Date(now.getTime() + rule.lockMs) : null;
  return { failures, windowStart, lockedUntil };
}

/** A lock that has run out starts the count from scratch. */
function lockExpired(state: ThrottleState, now: Date) {
  return state.lockedUntil !== null && state.lockedUntil.getTime() <= now.getTime();
}

/** Whole minutes to show the user, at least 1. */
export function minutesLeft(ms: number) {
  return Math.max(1, Math.ceil(ms / MINUTE));
}
