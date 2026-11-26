// Removes the accounts the tests signed up. Plain SQL through `pg`: Playwright loads
// this file as CommonJS, which the generated (ESM) Prisma client can't be imported into.
// Their applications, CVs and the rest go with them (ON DELETE CASCADE in the schema).
import "dotenv/config";
import { Client } from "pg";

export default async function globalTeardown() {
  if (!process.env.DATABASE_URL) return;
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ id: string }>(`SELECT id FROM "User" WHERE email LIKE 'e2e-%@example.test'`);
    const ids = rows.map((r) => r.id);
    if (!ids.length) return;
    await client.query(`DELETE FROM "LoginThrottle" WHERE key = ANY($1)`, [ids.flatMap((id) => [`import:${id}`, `cover:${id}`])]);
    // Reset-request counters for the test emails, and for the local address the tests come from.
    await client.query(`DELETE FROM "LoginThrottle" WHERE key LIKE 'reset:e2e-%' OR key LIKE 'email:e2e-%' OR key IN ('reset:nobody-here@example.test', 'reset-ip:unknown', 'reset-ip:::1', 'reset-ip:127.0.0.1')`);
    await client.query(`DELETE FROM "User" WHERE id = ANY($1)`, [ids]);
  } finally {
    await client.end();
  }
}
