// Where to send someone after they sign in ("?next=/applications/new?..."),
// limited to paths on this site so the parameter can't become an open redirect.

const MAX_LENGTH = 8000;
const DEFAULT = "/dashboard";

/** The path itself when it is a same-site path to a signed-in page, otherwise null. */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string" || !value || value.length > MAX_LENGTH) return null;
  // Must be a path: "/x", not "//evil.com", "/\evil.com", "https://…" or "javascript:…".
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\\]/.test(value.split("?")[0])) return null;
  try {
    const url = new URL(value, "https://applytrack.invalid");
    if (url.origin !== "https://applytrack.invalid") return null;
    // Back to the auth pages would loop.
    if (["/login", "/signup"].includes(url.pathname) || url.pathname.startsWith("/auth/")) return null;
    return url.pathname + url.search;
  } catch {
    return null;
  }
}

export function nextPathOr(value: unknown, fallback = DEFAULT) {
  return safeNextPath(value) ?? fallback;
}
