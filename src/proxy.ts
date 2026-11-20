// Optimistic route protection: redirect based on the session cookie alone.
// Real authorization happens in the Data Access Layer (src/lib/dal.ts).
import { NextResponse, type NextRequest } from "next/server";
import { decryptSession } from "@/lib/token";

const PROTECTED = ["/dashboard", "/board", "/calendar", "/applications", "/resumes", "/profile", "/plans", "/settings"];
const AUTH_PAGES = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await decryptSession(request.cookies.get("applytrack_session")?.value);

  if (!session && PROTECTED.some((p) => pathname.startsWith(p))) {
    // Come back here after signing in (e.g. a job saved with the bookmarklet).
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  if (session && (AUTH_PAGES.includes(pathname) || pathname === "/")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
