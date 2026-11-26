// Target of the "Verify your email" link. The token alone proves the inbox, so no
// session is needed; mail scanners that open the link first only verify it early.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { consumeAuthToken } from "@/lib/auth-token-store";

export async function GET(request: NextRequest) {
  const user = await consumeAuthToken(request.nextUrl.searchParams.get("token"), "VERIFY_EMAIL");
  if (user) {
    await db.user.updateMany({ where: { id: user.id, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
  }
  return NextResponse.redirect(new URL(`/email-verified?status=${user ? "ok" : "invalid"}`, request.url));
}
