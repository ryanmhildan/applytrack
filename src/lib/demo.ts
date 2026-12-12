// The shared demo account. Whoever signs in to it shares it, so actions that would
// lock others out (password, sign out everywhere, delete) or reach the outside
// world (emails, profile photo) are refused for it, and the seed and a daily cron
// rebuild its data so the dates stay fresh.
export const DEMO_EMAIL = "demo@applytrack.dev";

/** The local password, printed on the landing page and in the README. */
const LOCAL_DEMO_PASSWORD = "demo1234";

// Vercel sets VERCEL=1 on every build and request.
const onDeployedSite = () => process.env.VERCEL === "1";

export function isDemoAccount(email: string) {
  return email.toLowerCase() === DEMO_EMAIL;
}

/**
 * The demo account's password, or null when there is no demo account. Locally it is
 * the public demo1234. The deployed site never uses that: it takes DEMO_PASSWORD
 * from its environment, known only to whoever set it, and has no demo account
 * without one.
 */
export function demoPassword(): string | null {
  const configured = process.env.DEMO_PASSWORD?.trim();
  if (configured) return configured;
  return onDeployedSite() ? null : LOCAL_DEMO_PASSWORD;
}

/** The landing page offers the demo (button, sign-in details, FAQ entry) only locally. */
export function demoOnLanding() {
  return !onDeployedSite() && demoPassword() !== null;
}
