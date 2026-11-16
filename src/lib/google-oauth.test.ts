import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { authorizationUrl, newTransaction, parseTransaction, redirectUri, googleConfig } = await import("./google-oauth");

afterEach(() => vi.unstubAllEnvs());

describe("google oauth helpers", () => {
  it("builds an authorization URL with state, nonce and an S256 PKCE challenge", () => {
    const tx = newTransaction();
    const url = authorizationUrl("client-123", "http://localhost:3100/auth/google/callback", tx);
    const p = url.searchParams;

    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(p.get("client_id")).toBe("client-123");
    expect(p.get("scope")).toBe("openid email profile");
    expect(p.get("state")).toBe(tx.state);
    expect(p.get("nonce")).toBe(tx.nonce);
    expect(p.get("code_challenge_method")).toBe("S256");
    expect(p.get("code_challenge")).toBe(createHash("sha256").update(tx.verifier).digest("base64url"));
    // The verifier itself must never leave the server.
    expect(url.toString()).not.toContain(tx.verifier);
  });

  it("creates unpredictable transactions", () => {
    expect(newTransaction().state).not.toBe(newTransaction().state);
  });

  it("parses only well-formed transaction cookies", () => {
    const tx = newTransaction();
    expect(parseTransaction(JSON.stringify(tx))).toEqual(tx);
    expect(parseTransaction(undefined)).toBeNull();
    expect(parseTransaction("not json")).toBeNull();
    expect(parseTransaction(JSON.stringify({ state: "x" }))).toBeNull();
  });

  it("derives the redirect URI from the request, or APP_URL when set", () => {
    vi.stubEnv("APP_URL", "");
    expect(redirectUri("http://localhost:3100")).toBe("http://localhost:3100/auth/google/callback");
    vi.stubEnv("APP_URL", "https://applytrack.example.com");
    expect(redirectUri("http://internal:3000")).toBe("https://applytrack.example.com/auth/google/callback");
  });

  it("is disabled until both client id and secret are set", () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
    expect(googleConfig()).toBeNull();
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secret");
    expect(googleConfig()).toEqual({ clientId: "id", clientSecret: "secret" });
  });
});
