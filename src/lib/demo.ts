// The shared demo account. Whoever signs in to it shares it, so actions that would
// lock others out (password, sign out everywhere, delete) or reach the outside
// world (emails, profile photo) are refused for it, and the seed and a daily cron
// rebuild its data so the dates stay fresh.
export const DEMO_EMAIL = "demo@applytrack.dev";

/** The public password, printed on the landing page and in the README. */
const PUBLIC_DEMO_PASSWORD = "demo1234";

/**
 * DEMO_MODE decides who can use the demo account:
 * - "public" (the default): the landing page offers it with the password demo1234.
 * - "private": it opens only with DEMO_PASSWORD, and the landing page says nothing
 *   about it. Without DEMO_PASSWORD there is no demo account.
 * - "off": no demo account.
 */
export type DemoMode = "public" | "private" | "off";

export function demoMode(): DemoMode {
  const mode = process.env.DEMO_MODE?.trim().toLowerCase();
  return mode === "private" || mode === "off" ? mode : "public";
}

export function isDemoAccount(email: string) {
  return email.toLowerCase() === DEMO_EMAIL;
}

/**
 * The demo account's password, or null when there is no demo account. A public demo
 * always uses demo1234, never DEMO_PASSWORD, so a secret left in the environment is
 * not printed on the landing page.
 */
export function demoPassword(): string | null {
  switch (demoMode()) {
    case "public":
      return PUBLIC_DEMO_PASSWORD;
    case "private":
      return process.env.DEMO_PASSWORD?.trim() || null;
    case "off":
      return null;
  }
}

/** The landing page offers the demo (button, sign-in details, FAQ entry) only when it is public. */
export function demoOnLanding() {
  return demoMode() === "public";
}
