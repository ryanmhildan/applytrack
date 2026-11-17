import "server-only";
import { cookies } from "next/headers";
import { encryptSession, decryptSession, SESSION_TTL_MS } from "./token";

const COOKIE_NAME = "applytrack_session";

/** Name, signed value and options of a fresh session cookie for a user at the given session version. */
export async function sessionCookie(userId: string, version: number) {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const value = await encryptSession({ userId, expiresAt: expiresAt.toISOString(), version });
  return {
    name: COOKIE_NAME,
    value,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

export async function createSession(userId: string, version: number) {
  const store = await cookies();
  store.set(await sessionCookie(userId, version));
}

export async function readSession() {
  const store = await cookies();
  return decryptSession(store.get(COOKIE_NAME)?.value);
}

export async function deleteSession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export { COOKIE_NAME };
