// Step 2 of "Continue with Google": Google redirects back here with a code.
// Signs the user in, linking or creating the ApplyTrack account by email.
import { NextResponse, type NextRequest } from "next/server";
import { nextPathOr } from "@/lib/return-to";
import { db } from "@/lib/db";
import { sessionCookie } from "@/lib/session";
import {
  OAUTH_COOKIE,
  fetchGoogleProfile,
  googleConfig,
  parseTransaction,
  redirectUri,
  type GoogleProfile,
} from "@/lib/google-oauth";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tx = parseTransaction(request.cookies.get(OAUTH_COOKIE)?.value);

  const finish = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url));
    response.cookies.delete({ name: OAUTH_COOKIE, path: "/auth/google" });
    return response;
  };

  // The user closed the account picker or denied access.
  if (params.get("error")) return finish("/login?error=google_cancelled");

  const config = googleConfig();
  if (!config) return finish("/login?error=google_unconfigured");

  const code = params.get("code");
  if (!tx || !code || params.get("state") !== tx.state) return finish("/login?error=google_failed");

  let user: { id: string; sessionVersion: number };
  try {
    const profile = await fetchGoogleProfile(code, redirectUri(request.nextUrl.origin), tx, config);
    user = await findOrCreateUser(profile);
  } catch (error) {
    console.error("Google sign-in failed:", error);
    return finish("/login?error=google_failed");
  }

  const response = finish(nextPathOr(tx.next));
  response.cookies.set(await sessionCookie(user.id, user.sessionVersion));
  return response;
}

async function findOrCreateUser({ googleId, email, name, picture }: GoogleProfile) {
  // Refresh the Google photo on every sign-in; an uploaded photo still wins.
  const select = { id: true, sessionVersion: true } as const;
  const byGoogle = await db.user.findUnique({ where: { googleId }, select });
  if (byGoogle) {
    await db.user.update({ where: { id: byGoogle.id }, data: { googlePicture: picture } });
    return byGoogle;
  }

  // Same (Google-verified) email as an existing password account: link them.
  const byEmail = await db.user.findUnique({ where: { email }, select: { ...select, emailVerifiedAt: true } });
  if (byEmail) {
    // Google just proved who owns this address. If the password account never did,
    // its password may have been set by someone else (signing up with an address
    // that isn't theirs): drop it and end its sessions, so only the owner gets in.
    const unproven = !byEmail.emailVerifiedAt;
    return db.user.update({
      where: { id: byEmail.id },
      data: {
        googleId,
        googlePicture: picture,
        emailVerifiedAt: byEmail.emailVerifiedAt ?? new Date(),
        ...(unproven && { passwordHash: null, sessionVersion: { increment: 1 } }),
      },
      select,
    });
  }

  return db.user.create({ data: { name, email, googleId, googlePicture: picture, emailVerifiedAt: new Date() }, select });
}
