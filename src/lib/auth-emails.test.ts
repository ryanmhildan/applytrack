import { describe, expect, it } from "vitest";
import { buildAuthEmail } from "./auth-emails";
import en from "@/i18n/dictionaries/en";
import id from "@/i18n/dictionaries/id";

const url = "https://applytrack.example.com/reset-password?token=abc_DEF-123";

describe("auth emails", () => {
  it("carry the link in both the HTML and the plain text", () => {
    const email = buildAuthEmail("reset", { copy: en.authEmail, name: "Budi", url });
    expect(email.subject).toBe(en.authEmail.reset.subject);
    expect(email.text).toContain(url);
    expect(email.text).toContain("Hi Budi,");
    expect(email.html).toContain(`href="${url}"`);
    expect(email.html).toContain(en.authEmail.reset.expiry);
  });

  it("escape the name, so it can't inject markup", () => {
    const email = buildAuthEmail("verify", { copy: id.authEmail, name: `<img src=x onerror="x">`, url });
    expect(email.html).not.toContain("<img");
    expect(email.html).toContain("&lt;img");
    expect(email.subject).toBe(id.authEmail.verify.subject);
  });
});
