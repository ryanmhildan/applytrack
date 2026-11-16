// Clears a session cookie whose user no longer exists (e.g. after the database
// was reseeded), then sends the visitor to /login. Without this, the proxy sees
// a valid cookie and bounces /login back to /dashboard forever.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME } from "@/lib/session";

export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.delete(COOKIE_NAME);
  return response;
}
