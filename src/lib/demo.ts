// The shared demo account shown on the landing page. Anyone can sign in to it, so
// actions that would lock other visitors out (password, sign out everywhere, delete)
// or reach the outside world (emails, profile photo) are refused for it, and the
// daily cron rebuilds its data so the dates stay fresh.
export const DEMO_EMAIL = "demo@applytrack.dev";
export const DEMO_PASSWORD = "demo1234";

export function isDemoAccount(email: string) {
  return email.toLowerCase() === DEMO_EMAIL;
}
