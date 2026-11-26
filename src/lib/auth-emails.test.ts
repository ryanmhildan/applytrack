import { describe, expect, it } from "vitest";
import { buildAuthEmail, buildEmailChangedNotice } from "./auth-emails";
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

  it("send the email-change link with its own copy", () => {
    const email = buildAuthEmail("change", { copy: en.authEmail, name: "Budi", url });
    expect(email.subject).toBe(en.authEmail.change.subject);
    expect(email.html).toContain(`href="${url}"`);
    expect(email.text).toContain(en.authEmail.change.expiry);
  });

  it("tell the old address where the account went, with nothing to click", () => {
    const notice = buildEmailChangedNotice({ copy: id.authEmail, name: "Budi", newEmail: "budi<baru>@example.com" });
    expect(notice.subject).toBe(id.authEmail.changed.subject);
    expect(notice.text).toContain("budi<baru>@example.com");
    expect(notice.html).toContain("budi&lt;baru&gt;@example.com");
    expect(notice.html).not.toContain("<a ");
  });
});
