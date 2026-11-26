// Database side of the sign-in rate limit (policy in rate-limit.ts).
import "server-only";
import { headers } from "next/headers";
import { db } from "./db";
import { COVER_LETTER_RULE, EMAIL_RULE, IMPORT_RULE, IP_RULE, RESET_EMAIL_RULE, RESET_IP_RULE, lockRemaining, recordFailure, type ThrottleRule } from "./rate-limit";

type Key = { key: string; rule: ThrottleRule };

/** Client address as reported by the hosting proxy; "unknown" when there is none (local dev). */
async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

async function keysFor(email: string): Promise<Key[]> {
  return [
    { key: `email:${email.toLowerCase()}`, rule: EMAIL_RULE },
    { key: `ip:${await clientIp()}`, rule: IP_RULE },
  ];
}

/** Milliseconds until sign-in is allowed again for this email/address, 0 if it is allowed now. */
export async function loginLockRemaining(email: string) {
  const keys = await keysFor(email);
  const rows = await db.loginThrottle.findMany({ where: { key: { in: keys.map((k) => k.key) } } });
  const now = new Date();
  return Math.max(0, ...rows.map((r) => lockRemaining(r, now)));
}

/** Counts a failed sign-in against both the email and the address. */
export async function recordLoginFailure(email: string) {
  const now = new Date();
  for (const { key, rule } of await keysFor(email)) {
    const current = await db.loginThrottle.findUnique({ where: { key } });
    const next = recordFailure(current, rule, now);
    await db.loginThrottle.upsert({ where: { key }, create: { key, ...next }, update: next });
  }
}

/**
 * Counts one link import for the user. Returns false (and counts nothing) once the
 * user is over IMPORT_RULE; the counter shares the table with sign-in throttling.
 */
export async function takeImportSlot(userId: string) {
  return (await takeSlot(`import:${userId}`, IMPORT_RULE)) === 0;
}

/** Counts one AI cover letter for the user. Returns the milliseconds to wait when over COVER_LETTER_RULE, 0 when it may go ahead. */
export function takeCoverLetterSlot(userId: string) {
  return takeSlot(`cover:${userId}`, COVER_LETTER_RULE);
}

/** Counts one use against a rule; once over it, counts nothing and returns how long the lock lasts. */
async function takeSlot(key: string, rule: ThrottleRule) {
  const now = new Date();
  const current = await db.loginThrottle.findUnique({ where: { key } });
  const locked = lockRemaining(current, now);
  if (locked > 0) return locked;
  const next = recordFailure(current, rule, now);
  await db.loginThrottle.upsert({ where: { key }, create: { key, ...next }, update: next });
  return 0;
}

/**
 * Counts one password reset request against the email and the address, whether or
 * not the account exists (so the limit says nothing about which emails are registered).
 * Returns the milliseconds to wait when over the limit, 0 when the request may go ahead.
 */
export async function takeResetSlot(email: string) {
  const keys: Key[] = [
    { key: `reset:${email.toLowerCase()}`, rule: RESET_EMAIL_RULE },
    { key: `reset-ip:${await clientIp()}`, rule: RESET_IP_RULE },
  ];
  const now = new Date();
  const rows = await db.loginThrottle.findMany({ where: { key: { in: keys.map((k) => k.key) } } });
  const wait = Math.max(0, ...rows.map((r) => lockRemaining(r, now)));
  if (wait > 0) return wait;
  for (const { key, rule } of keys) {
    const next = recordFailure(rows.find((r) => r.key === key) ?? null, rule, now);
    await db.loginThrottle.upsert({ where: { key }, create: { key, ...next }, update: next });
  }
  return 0;
}

/** A successful sign-in clears the account's counter (the address counter keeps running). */
export async function clearLoginFailures(email: string) {
  await db.loginThrottle.deleteMany({ where: { key: `email:${email.toLowerCase()}` } });
}
