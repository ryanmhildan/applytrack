// Database side of one-time links (rules in auth-token.ts).
import "server-only";
import { db } from "./db";
import { hashToken, isTokenShaped, newToken, tokenExpiry, type AuthTokenPurpose } from "./auth-token";

/** Issues a link token, replacing any earlier one for the same purpose. Returns the token for the email. */
export async function issueAuthToken(userId: string, purpose: AuthTokenPurpose) {
  const token = newToken();
  await db.$transaction([
    db.authToken.deleteMany({ where: { userId, purpose } }),
    db.authToken.create({ data: { userId, purpose, tokenHash: hashToken(token), expiresAt: tokenExpiry(purpose) } }),
  ]);
  return token;
}

/** When the last link of this purpose went out, to space out resends. */
export async function lastAuthTokenAt(userId: string, purpose: AuthTokenPurpose) {
  const last = await db.authToken.findFirst({ where: { userId, purpose }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  return last?.createdAt ?? null;
}

/** The user a still-valid token belongs to, without using it up (the reset page shows its form with this). */
export async function peekAuthToken(token: unknown, purpose: AuthTokenPurpose) {
  if (!isTokenShaped(token)) return null;
  const row = await db.authToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, purpose: true, expiresAt: true, user: { select: { id: true, email: true, name: true } } },
  });
  if (!row || row.purpose !== purpose || row.expiresAt <= new Date()) return null;
  return { tokenId: row.id, user: row.user };
}

/**
 * Uses a token up: it works once. Two requests racing with the same link both
 * find it, but only the one that deletes it gets the user back.
 */
export async function consumeAuthToken(token: unknown, purpose: AuthTokenPurpose) {
  const found = await peekAuthToken(token, purpose);
  if (!found) return null;
  const { count } = await db.authToken.deleteMany({ where: { id: found.tokenId } });
  return count === 1 ? found.user : null;
}
