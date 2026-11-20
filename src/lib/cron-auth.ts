// Vercel Cron (and any other scheduler) calls the /api/cron routes with
// "Authorization: Bearer <CRON_SECRET>".
import "server-only";
import { timingSafeEqual } from "node:crypto";

/** A JSON error response when the request may not run the job, null when it may. */
export function cronDenied(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return Response.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
