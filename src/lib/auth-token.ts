// One-time links for password reset, email verification and email changes: the token rules,
// kept free of the database so they can be tested directly.
import { createHash, randomBytes } from "node:crypto";

export type AuthTokenPurpose = "RESET_PASSWORD" | "VERIFY_EMAIL" | "CHANGE_EMAIL";

const MINUTE = 60 * 1000;

/** How long a link works. Links that hand over the account are short-lived; a verification link waits a day. */
export const TOKEN_TTL_MS: Record<AuthTokenPurpose, number> = {
  RESET_PASSWORD: 30 * MINUTE,
  VERIFY_EMAIL: 24 * 60 * MINUTE,
  CHANGE_EMAIL: 60 * MINUTE,
};

/** A new link may be sent this long after the previous one at the earliest. */
export const RESEND_COOLDOWN_MS = MINUTE;

/** 32 random bytes, URL-safe: what goes in the link. */
export function newToken() {
  return randomBytes(32).toString("base64url");
}

/** What the database stores: the token itself never is. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Anything that is not the shape newToken produces is refused before touching the database. */
export function isTokenShaped(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

export function tokenExpiry(purpose: AuthTokenPurpose, now = new Date()) {
  return new Date(now.getTime() + TOKEN_TTL_MS[purpose]);
}

/** Milliseconds until another link may be sent, 0 when it may be sent now. */
export function resendWait(lastSentAt: Date | null | undefined, now = new Date()) {
  if (!lastSentAt) return 0;
  return Math.max(0, lastSentAt.getTime() + RESEND_COOLDOWN_MS - now.getTime());
}
