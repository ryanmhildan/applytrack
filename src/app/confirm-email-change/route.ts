// Target of the "Confirm new email" link, sent to the new address from Settings.
// Opening it proves that inbox, so the account switches over to it here.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { consumeAuthToken } from "@/lib/auth-token-store";
import { sendEmailChangedNotice } from "@/lib/auth-mail";

async function applyEmailChange(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, pendingEmail: true } });
  if (!user?.pendingEmail) return false;
  const newEmail = user.pendingEmail;
  // Someone else may have signed up with the address since the link went out.
  if (await db.user.findUnique({ where: { email: newEmail }, select: { id: true } })) return false;

  try {
    await db.$transaction([
      db.user.update({
        where: { id: user.id },
        data: { email: newEmail, pendingEmail: null, emailVerifiedAt: new Date() },
      }),
      // Reset and verification links went to the old address: they no longer apply.
      db.authToken.deleteMany({ where: { userId: user.id, purpose: { in: ["RESET_PASSWORD", "VERIFY_EMAIL"] } } }),
    ]);
  } catch {
    // The unique index caught a sign-up with the same address in the meantime.
    return false;
  }
  await sendEmailChangedNotice(user, user.email, newEmail);
  return true;
}

export async function GET(request: NextRequest) {
  const user = await consumeAuthToken(request.nextUrl.searchParams.get("token"), "CHANGE_EMAIL");
  const ok = user ? await applyEmailChange(user.id) : false;
  return NextResponse.redirect(new URL(`/email-verified?status=${ok ? "changed" : "change-invalid"}`, request.url));
}
