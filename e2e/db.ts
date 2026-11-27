// Direct database access for tests that need what only an inbox would hold.
// Plain SQL through `pg`, like global-teardown.ts: Playwright can't load the Prisma client.
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { hashToken, newToken, tokenExpiry, type AuthTokenPurpose } from "../src/lib/auth-token";

async function withClient<T>(run: (client: Client) => Promise<T>) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

/**
 * A working one-time link for the account, as the email would carry it. It replaces
 * the one the app sent, exactly like asking for a new link does.
 */
export async function issueLinkToken(email: string, purpose: AuthTokenPurpose) {
  const token = newToken();
  await withClient(async (client) => {
    const { rows } = await client.query<{ id: string }>(`SELECT id FROM "User" WHERE email = $1`, [email]);
    if (!rows[0]) throw new Error(`no user ${email}`);
    await client.query(`DELETE FROM "AuthToken" WHERE "userId" = $1 AND purpose = $2`, [rows[0].id, purpose]);
    await client.query(
      `INSERT INTO "AuthToken" (id, "userId", purpose, "tokenHash", "expiresAt") VALUES ($1, $2, $3, $4, $5)`,
      [randomUUID(), rows[0].id, purpose, hashToken(token), tokenExpiry(purpose)],
    );
  });
  return token;
}

/** Marks the account's email as verified, for tests about something else. */
export async function markEmailVerified(email: string) {
  await withClient((client) => client.query(`UPDATE "User" SET "emailVerifiedAt" = now() WHERE email = $1`, [email]));
}

/** Puts the account on a plan, the way `npm run db:set-plan` does. */
export async function setPlan(email: string, plan: "FREE" | "PLUS" | "PRO") {
  await withClient((client) => client.query(`UPDATE "User" SET plan = $2 WHERE email = $1`, [email, plan]));
}

/** A saved cover letter for the application, as if Gemini had written it. */
export async function insertCoverLetter(applicationId: string, body: string) {
  await withClient((client) =>
    client.query(
      `INSERT INTO "CoverLetter" ("applicationId", language, body, "generatedAt", "updatedAt") VALUES ($1, 'en', $2, now(), now())`,
      [applicationId, body],
    ),
  );
}

/** Sets how many AI cover letters the account has written this month (WIB). */
export async function setCoverLettersUsed(email: string, used: number) {
  const { quotaMonth } = await import("../src/lib/plans");
  await withClient((client) =>
    client.query(`UPDATE "User" SET "coverLetterMonth" = $2, "coverLettersUsed" = $3 WHERE email = $1`, [email, quotaMonth(), used]),
  );
}

/** Keeps a job ad on an application, as an import would. */
export async function setJobDescription(applicationId: string, text: string) {
  await withClient((client) => client.query(`UPDATE "Application" SET "jobDescription" = $2 WHERE id = $1`, [applicationId, text]));
}

/** The job ad kept on an application. */
export async function jobDescriptionOf(applicationId: string) {
  return withClient(async (client) => {
    const { rows } = await client.query<{ jobDescription: string | null }>(`SELECT "jobDescription" FROM "Application" WHERE id = $1`, [
      applicationId,
    ]);
    return rows[0]?.jobDescription ?? null;
  });
}
