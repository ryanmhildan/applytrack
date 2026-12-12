import { afterEach, describe, expect, it, vi } from "vitest";
import { demoMode, demoOnLanding, demoPassword, isDemoAccount } from "./demo";

describe("demo account", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is public with demo1234 by default, and shows on the landing page", () => {
    vi.stubEnv("DEMO_MODE", "");
    vi.stubEnv("DEMO_PASSWORD", "");
    expect(demoMode()).toBe("public");
    expect(demoPassword()).toBe("demo1234");
    expect(demoOnLanding()).toBe(true);
  });

  it("never prints DEMO_PASSWORD on a public demo", () => {
    vi.stubEnv("DEMO_MODE", "public");
    vi.stubEnv("DEMO_PASSWORD", "a-secret-only-the-owner-knows");
    expect(demoPassword()).toBe("demo1234");
  });

  it("opens a private demo only with DEMO_PASSWORD, and keeps it off the landing page", () => {
    vi.stubEnv("DEMO_MODE", " Private ");
    vi.stubEnv("DEMO_PASSWORD", "  a-secret-only-the-owner-knows  ");
    expect(demoPassword()).toBe("a-secret-only-the-owner-knows");
    expect(demoOnLanding()).toBe(false);
  });

  it("has no demo account when private without DEMO_PASSWORD, or off", () => {
    vi.stubEnv("DEMO_MODE", "private");
    vi.stubEnv("DEMO_PASSWORD", "");
    expect(demoPassword()).toBeNull();
    expect(demoOnLanding()).toBe(false);

    vi.stubEnv("DEMO_MODE", "off");
    vi.stubEnv("DEMO_PASSWORD", "a-secret-only-the-owner-knows");
    expect(demoPassword()).toBeNull();
    expect(demoOnLanding()).toBe(false);
  });

  it("recognises the address in any case", () => {
    expect(isDemoAccount("Demo@ApplyTrack.dev")).toBe(true);
    expect(isDemoAccount("someone@applytrack.dev")).toBe(false);
  });
});
