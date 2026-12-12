// Rebuilds the shared demo account once a day (see vercel.json), so whatever was
// changed in it is undone and the sample dates stay relative to today.
import { cronDenied } from "@/lib/cron-auth";
import { db } from "@/lib/db";
import { demoPassword } from "@/lib/demo";
import { resetDemoAccount } from "../../../../../prisma/demo-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = cronDenied(request);
  if (denied) return denied;
  const password = demoPassword();
  if (!password) return Response.json({ demo: "off" });
  const applications = await resetDemoAccount(db, password);
  return Response.json({ applications });
}
