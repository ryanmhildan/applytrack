import { describe, expect, it } from "vitest";
import { RESEND_COOLDOWN_MS, TOKEN_TTL_MS, hashToken, isTokenShaped, newToken, resendWait, tokenExpiry } from "./auth-token";

describe("auth tokens", () => {
  it("are random, URL-safe and stored only as a hash", () => {
    const a = newToken();
    const b = newToken();
    expect(a).not.toBe(b);
    expect(isTokenShaped(a)).toBe(true);
    expect(hashToken(a)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(a)).toBe(hashToken(a));
    expect(hashToken(a)).not.toBe(hashToken(b));
  });

  it("refuses anything that is not a token before a lookup", () => {
    for (const bad of [undefined, null, "", "short", `${newToken()}x`, "a".repeat(42) + "/", ["x"]]) {
      expect(isTokenShaped(bad)).toBe(false);
    }
  });

  it("expire after 30 minutes for a reset and a day for verification", () => {
    const now = new Date("2026-11-26T08:00:00Z");
    expect(tokenExpiry("RESET_PASSWORD", now).toISOString()).toBe("2026-11-26T08:30:00.000Z");
    expect(tokenExpiry("VERIFY_EMAIL", now).getTime() - now.getTime()).toBe(TOKEN_TTL_MS.VERIFY_EMAIL);
  });

  it("space out resends by a minute", () => {
    const now = new Date("2026-11-26T08:00:00Z");
    expect(resendWait(null, now)).toBe(0);
    expect(resendWait(new Date(now.getTime() - 20_000), now)).toBe(RESEND_COOLDOWN_MS - 20_000);
    expect(resendWait(new Date(now.getTime() - RESEND_COOLDOWN_MS), now)).toBe(0);
  });
});
