// Rebuilds the shared demo account once a day (see vercel.json), so whatever
// visitors changed is undone and the sample dates stay relative to today.
import { cronDenied } from "@/lib/cron-auth";
import { db } from "@/lib/db";
import { resetDemoAccount } from "../../../../../prisma/demo-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = cronDenied(request);
  if (denied) return denied;
  const applications = await resetDemoAccount(db);
  return Response.json({ applications });
}
