// Sends the account emails: password reset, verification and email change.
import "server-only";
import { issueAuthToken } from "./auth-token-store";
import { buildAuthEmail, buildEmailChangedNotice, type AuthEmailKind } from "./auth-emails";
import { requestOrigin } from "./interviews";
import { sendEmail } from "./mailer";
import { getI18n } from "@/i18n/server";

/**
 * Base URL for links that sign someone in or change a password. A link built from
 * request headers could be pointed at another site by a forged Host header, so
 * production uses APP_URL, or the domain Vercel says is the production one.
 */
async function trustedBaseUrl() {
  const configured = process.env.APP_URL?.trim() || (process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`);
  if (configured) return configured.replace(/\/+$/, "");
  if (process.env.NODE_ENV === "production") throw new Error("Set APP_URL so emails can link back to the app");
  return requestOrigin();
}

const PATHS: Record<AuthEmailKind, string> = { reset: "/reset-password", verify: "/verify-email", change: "/confirm-email-change" };
const PURPOSES = { reset: "RESET_PASSWORD", verify: "VERIFY_EMAIL", change: "CHANGE_EMAIL" } as const;

/**
 * Issues a fresh one-time link and emails it, to `to` when given (a new address
 * being confirmed) or else to the account email. Returns false (and logs why) when it could not be sent.
 */
export async function sendAuthLink(kind: AuthEmailKind, user: { id: string; name: string; email: string }, to = user.email) {
  try {
    const [token, base, { t }] = await Promise.all([
      issueAuthToken(user.id, PURPOSES[kind]),
      trustedBaseUrl(),
      getI18n(),
    ]);
    const email = buildAuthEmail(kind, { copy: t.authEmail, name: user.name, url: `${base}${PATHS[kind]}?token=${token}` });
    const result = await sendEmail({ to, ...email });
    if (!result.ok) console.error(`[auth-mail] ${kind} email for ${user.id} failed: ${result.error}`);
    return result.ok;
  } catch (error) {
    console.error(`[auth-mail] ${kind} email for ${user.id} failed:`, error instanceof Error ? error.message : error);
    return false;
  }
}

/** Tells the old address that the account now uses `newEmail`. Best effort: a failure is only logged. */
export async function sendEmailChangedNotice(user: { id: string; name: string }, oldEmail: string, newEmail: string) {
  try {
    const { t } = await getI18n();
    const result = await sendEmail({ to: oldEmail, ...buildEmailChangedNotice({ copy: t.authEmail, name: user.name, newEmail }) });
    if (!result.ok) console.error(`[auth-mail] email-changed notice for ${user.id} failed: ${result.error}`);
  } catch (error) {
    console.error(`[auth-mail] email-changed notice for ${user.id} failed:`, error instanceof Error ? error.message : error);
  }
}
