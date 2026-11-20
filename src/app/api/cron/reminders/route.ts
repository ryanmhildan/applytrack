// Morning reminder run. Call once a day around 07:00 WIB (00:00 UTC) with
// "Authorization: Bearer <CRON_SECRET>": Vercel Cron sends that header itself
// (see vercel.json); any other scheduler can do the same with curl.
import { cronDenied } from "@/lib/cron-auth";
import { appBaseUrl, sendDailyReminders } from "@/lib/reminder-run";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = cronDenied(request);
  if (denied) return denied;
  const summary = await sendDailyReminders(appBaseUrl(new URL(request.url).origin));
  return Response.json(summary);
}
