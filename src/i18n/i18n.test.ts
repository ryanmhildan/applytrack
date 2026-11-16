import { describe, expect, it } from "vitest";
import { createSchemas } from "@/lib/validation";
import { DICTIONARIES } from "./dictionaries";
import { DEFAULT_LOCALE, isLocale, isTheme } from "./config";

/** Every key path in a dictionary, so the two languages can be compared at runtime too. */
function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("i18n", () => {
  it("defaults to English", () => {
    expect(DEFAULT_LOCALE).toBe("en");
  });

  it("has the same keys in English and Indonesian", () => {
    expect(keys(DICTIONARIES.id).sort()).toEqual(keys(DICTIONARIES.en).sort());
  });

  it("validates cookie values", () => {
    expect(isLocale("id")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("system")).toBe(false);
  });

  it("returns validation errors in the requested language", () => {
    const input = { name: "Andra", email: "me@example.com", password: "short1" };
    const en = createSchemas(DICTIONARIES.en).SignupSchema.safeParse(input);
    const id = createSchemas(DICTIONARIES.id).SignupSchema.safeParse(input);
    expect(en.error?.issues[0].message).toBe("At least 8 characters.");
    expect(id.error?.issues[0].message).toBe("Minimal 8 karakter.");
  });
});
