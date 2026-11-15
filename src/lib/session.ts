import "server-only";
import { cookies } from "next/headers";
import { encryptSession, decryptSession, SESSION_TTL_MS } from "./token";

const COOKIE_NAME = "applytrack_session";

export async function createSession(userId: string) {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const token = await encryptSession({ userId, expiresAt: expiresAt.toISOString() });
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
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
