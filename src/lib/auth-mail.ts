// Sends the password reset and verification emails.
import "server-only";
import { issueAuthToken } from "./auth-token-store";
import { buildAuthEmail, type AuthEmailKind } from "./auth-emails";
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

const PATHS: Record<AuthEmailKind, string> = { reset: "/reset-password", verify: "/verify-email" };

/** Issues a fresh one-time link and emails it. Returns false (and logs why) when the email could not be sent. */
export async function sendAuthLink(kind: AuthEmailKind, user: { id: string; name: string; email: string }) {
  try {
    const [token, base, { t }] = await Promise.all([
      issueAuthToken(user.id, kind === "reset" ? "RESET_PASSWORD" : "VERIFY_EMAIL"),
      trustedBaseUrl(),
      getI18n(),
    ]);
    const email = buildAuthEmail(kind, { copy: t.authEmail, name: user.name, url: `${base}${PATHS[kind]}?token=${token}` });
    const result = await sendEmail({ to: user.email, ...email });
    if (!result.ok) console.error(`[auth-mail] ${kind} email for ${user.id} failed: ${result.error}`);
    return result.ok;
  } catch (error) {
    console.error(`[auth-mail] ${kind} email for ${user.id} failed:`, error instanceof Error ? error.message : error);
    return false;
  }
}
