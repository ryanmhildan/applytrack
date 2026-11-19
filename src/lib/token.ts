// Signed session tokens (JWT, HS256). Kept free of Next.js imports so it can
// run in the proxy, in server code, and in unit tests.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type SessionPayload = {
  userId: string;
  expiresAt: string;
  /** User.sessionVersion when the token was issued; a newer version on the user revokes it. */
  version: number;
};

function getKey(secret = process.env.SESSION_SECRET) {
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set and at least 32 characters long.");
  }
  return new TextEncoder().encode(secret);
}

export async function encryptSession(payload: SessionPayload, secret?: string) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(new Date(payload.expiresAt))
    .sign(getKey(secret));
}

export async function decryptSession(
  token: string | undefined,
  secret?: string,
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getKey(secret), {
      algorithms: ["HS256"],
    });
    if (typeof payload.userId !== "string") return null;
    // Tokens issued before versioning existed count as version 0.
    const version = typeof payload.version === "number" ? payload.version : 0;
    return { userId: payload.userId, expiresAt: String(payload.expiresAt), version };
  } catch {
    return null;
  }
}

// "Turn off reminders" links in reminder emails. They don't expire, so a link in
// an old email still works; the purpose claim keeps them from being used as sessions.
const UNSUBSCRIBE = "unsubscribe-reminders";

export async function signUnsubscribeToken(userId: string, secret?: string) {
  return new SignJWT({ purpose: UNSUBSCRIBE })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .sign(getKey(secret));
}

/** The user id the link was made for, or null. */
export async function verifyUnsubscribeToken(token: string | undefined, secret?: string): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getKey(secret), { algorithms: ["HS256"] });
    return payload.purpose === UNSUBSCRIBE && typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
