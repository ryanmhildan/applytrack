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
