// Morning reminder run. Call once a day around 07:00 WIB (00:00 UTC) with
// "Authorization: Bearer <CRON_SECRET>": Vercel Cron sends that header itself
// (see vercel.json); any other scheduler can do the same with curl.
import { timingSafeEqual } from "node:crypto";
import { appBaseUrl, sendDailyReminders } from "@/lib/reminder-run";

export const dynamic = "force-dynamic";

function authorized(header: string | null) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET?.trim()) {
    return Response.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  }
  if (!authorized(request.headers.get("authorization"))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await sendDailyReminders(appBaseUrl(new URL(request.url).origin));
  return Response.json(summary);
}
