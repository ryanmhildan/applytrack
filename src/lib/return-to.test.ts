import { describe, expect, it } from "vitest";
import { nextPathOr, safeNextPath } from "./return-to";

describe("return-to after sign-in", () => {
  it("keeps same-site paths with their query", () => {
    expect(safeNextPath("/applications/new?url=https%3A%2F%2Fid.jobstreet.com%2Fid%2Fjob%2F1&role=Dev")).toBe(
      "/applications/new?url=https%3A%2F%2Fid.jobstreet.com%2Fid%2Fjob%2F1&role=Dev",
    );
    expect(safeNextPath("/board")).toBe("/board");
  });

  it("rejects anything that could leave the site", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "/\\/evil.com", "javascript:alert(1)", "evil.com", "/%09/evil.com\\x", "", null, 42]) {
      expect(safeNextPath(bad), String(bad)).toBeNull();
    }
  });

  it("does not loop back to the sign-in pages", () => {
    expect(safeNextPath("/login?next=/board")).toBeNull();
    expect(safeNextPath("/auth/google")).toBeNull();
  });

  it("falls back to the dashboard", () => {
    expect(nextPathOr(undefined)).toBe("/dashboard");
    expect(nextPathOr("//evil.com")).toBe("/dashboard");
  });
});
