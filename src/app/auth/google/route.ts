// Step 1 of "Continue with Google": send the visitor to Google's account picker.
import { NextResponse, type NextRequest } from "next/server";
import {
  OAUTH_COOKIE,
  OAUTH_COOKIE_MAX_AGE,
  authorizationUrl,
  googleConfig,
  newTransaction,
  redirectUri,
} from "@/lib/google-oauth";

export function GET(request: NextRequest) {
  const config = googleConfig();
  if (!config) {
    return NextResponse.redirect(new URL("/login?error=google_unconfigured", request.url));
  }

  const tx = newTransaction();
  const response = NextResponse.redirect(
    authorizationUrl(config.clientId, redirectUri(request.nextUrl.origin), tx),
  );
  response.cookies.set(OAUTH_COOKIE, JSON.stringify(tx), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax still sends the cookie on Google's top-level redirect back to us.
    sameSite: "lax",
    path: "/auth/google",
    maxAge: OAUTH_COOKIE_MAX_AGE,
  });
  return response;
}
