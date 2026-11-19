// One-click unsubscribe (RFC 8058): mail apps POST here from their own
// "Unsubscribe" button, using the List-Unsubscribe header of reminder emails.
import { verifyUnsubscribeToken } from "@/lib/token";
import { turnOffReminders } from "@/lib/reminder-run";

export async function POST(request: Request) {
  const userId = await verifyUnsubscribeToken(new URL(request.url).searchParams.get("token") ?? undefined);
  if (!userId) return new Response(null, { status: 400 });
  await turnOffReminders(userId);
  return new Response(null, { status: 200 });
}
