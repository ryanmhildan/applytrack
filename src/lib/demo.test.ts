import { afterEach, describe, expect, it, vi } from "vitest";
import { demoOnLanding, demoPassword, isDemoAccount } from "./demo";

describe("demo account", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the public local password and shows on the landing page locally", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("DEMO_PASSWORD", "");
    expect(demoPassword()).toBe("demo1234");
    expect(demoOnLanding()).toBe(true);
  });

  it("never uses the public password on the deployed site", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("DEMO_PASSWORD", "");
    expect(demoPassword()).toBeNull();
    expect(demoOnLanding()).toBe(false);
  });

  it("takes the deployed site's password from DEMO_PASSWORD, and keeps it off the landing page", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("DEMO_PASSWORD", "  a-secret-only-the-owner-knows  ");
    expect(demoPassword()).toBe("a-secret-only-the-owner-knows");
    expect(demoOnLanding()).toBe(false);
  });

  it("recognises the address in any case", () => {
    expect(isDemoAccount("Demo@ApplyTrack.dev")).toBe(true);
    expect(isDemoAccount("someone@applytrack.dev")).toBe(false);
  });
});
