// The account emails: one-time links, and the notice sent to an old address. Pure: copy in, email out.
import type { Dictionary } from "@/i18n/dictionaries";

type Copy = Dictionary["authEmail"];
export type AuthEmailKind = "reset" | "verify" | "change";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** A one-button email in the same plain layout as the daily reminder. */
export function buildAuthEmail(kind: AuthEmailKind, input: { copy: Copy; name: string; url: string }) {
  const { copy, name, url } = input;
  const c = copy[kind];

  const text = [
    copy.greeting(name),
    "",
    c.intro,
    "",
    `${c.button}: ${url}`,
    "",
    c.expiry,
    c.ignore,
    "",
    "--",
    copy.footer,
  ].join("\n");

  const html =
    `<!doctype html><html><body style="margin:0;background:#f5f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;padding:28px">` +
    `<tr><td>` +
    `<p style="margin:0 0 20px;font-weight:600;font-size:16px;letter-spacing:0.18em;color:#1a3399">ATRA</p>` +
    `<p style="margin:0 0 4px">${escapeHtml(copy.greeting(name))}</p>` +
    `<p style="margin:0 0 24px;color:#334155">${escapeHtml(c.intro)}</p>` +
    `<a href="${escapeHtml(url)}" style="display:inline-block;background:#1a3399;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px">${escapeHtml(c.button)}</a>` +
    `<p style="margin:24px 0 4px;font-size:13px;color:#475569">${escapeHtml(c.expiry)}</p>` +
    `<p style="margin:0 0 16px;font-size:13px;color:#475569">${escapeHtml(c.ignore)}</p>` +
    `<p style="margin:0;font-size:12px;color:#64748b;word-break:break-all">${escapeHtml(copy.linkFallback)} ${escapeHtml(url)}</p>` +
    `</td></tr></table>` +
    `<p style="margin:16px 0 0;font-size:12px;color:#64748b">${escapeHtml(copy.footer)}</p>` +
    `</td></tr></table></body></html>`;

  return { subject: c.subject, text, html };
}

/**
 * Sent to the old address once an email change is confirmed, so a change the
 * owner did not make does not go unnoticed. No link: nothing to click in it.
 */
export function buildEmailChangedNotice(input: { copy: Copy; name: string; newEmail: string }) {
  const { copy, name, newEmail } = input;
  const c = copy.changed;
  const lines = [c.intro(newEmail), c.notYou];

  const text = [copy.greeting(name), "", ...lines, "", "--", copy.footer].join("\n");
  const html =
    `<!doctype html><html><body style="margin:0;background:#f5f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;padding:28px">` +
    `<tr><td>` +
    `<p style="margin:0 0 20px;font-weight:600;font-size:16px;letter-spacing:0.18em;color:#1a3399">ATRA</p>` +
    `<p style="margin:0 0 4px">${escapeHtml(copy.greeting(name))}</p>` +
    lines.map((line) => `<p style="margin:0 0 12px;color:#334155">${escapeHtml(line)}</p>`).join("") +
    `</td></tr></table>` +
    `<p style="margin:16px 0 0;font-size:12px;color:#64748b">${escapeHtml(copy.footer)}</p>` +
    `</td></tr></table></body></html>`;

  return { subject: c.subject, text, html };
}
