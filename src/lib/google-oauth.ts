// "Continue with Google": OAuth 2.0 authorization code flow with PKCE, and
// OpenID Connect ID-token verification against Google's published keys.
// Docs: https://developers.google.com/identity/openid-connect/openid-connect
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/** Short-lived cookie holding the state, PKCE verifier and nonce between the two redirects. */
export const OAUTH_COOKIE = "applytrack_google_oauth";
export const OAUTH_COOKIE_MAX_AGE = 10 * 60; // seconds

export type OAuthTransaction = { state: string; verifier: string; nonce: string; /** Same-site path to open after sign-in. */ next?: string };

export type GoogleProfile = { googleId: string; email: string; name: string; picture: string | null };

/** Keeps only https photo URLs on Google's own image host. */
function safePicture(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".googleusercontent.com") ? url.toString() : null;
  } catch {
    return null;
  }
}

export function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** The callback URL registered in Google Cloud. APP_URL wins behind a reverse proxy. */
export function redirectUri(requestOrigin: string) {
  const base = process.env.APP_URL?.trim() || requestOrigin;
  return new URL("/auth/google/callback", base).toString();
}

const random = () => randomBytes(32).toString("base64url");

export function newTransaction(): OAuthTransaction {
  return { state: random(), verifier: random(), nonce: random() };
}

export function authorizationUrl(clientId: string, redirect: string, tx: OAuthTransaction) {
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirect,
    response_type: "code",
    scope: "openid email profile",
    state: tx.state,
    nonce: tx.nonce,
    code_challenge: createHash("sha256").update(tx.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url;
}

export function parseTransaction(raw: string | undefined): OAuthTransaction | null {
  if (!raw) return null;
  try {
    const tx = JSON.parse(raw);
    return typeof tx?.state === "string" && typeof tx?.verifier === "string" && typeof tx?.nonce === "string"
      ? tx
      : null;
  } catch {
    return null;
  }
}

/** Swaps the authorization code for an ID token and returns the verified Google profile. */
export async function fetchGoogleProfile(
  code: string,
  redirect: string,
  tx: OAuthTransaction,
  config: { clientId: string; clientSecret: string },
): Promise<GoogleProfile> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: redirect,
      grant_type: "authorization_code",
      code_verifier: tx.verifier,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) throw new Error("Google did not return an ID token");

  const { payload } = await jwtVerify(id_token, JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: config.clientId,
  });
  if (payload.nonce !== tx.nonce) throw new Error("ID token nonce mismatch");
  // Only trust addresses Google has verified, since we may link to an existing account by email.
  if (payload.email_verified !== true || typeof payload.email !== "string" || !payload.sub) {
    throw new Error("Google account has no verified email");
  }

  const email = payload.email.toLowerCase();
  const name = typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : email.split("@")[0];
  // Same name limit as the signup form.
  return { googleId: payload.sub, email, name: name.slice(0, 60), picture: safePicture(payload.picture) };
}
