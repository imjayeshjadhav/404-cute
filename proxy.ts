import { NextResponse, type NextRequest } from "next/server";

/**
 * Passes the requested path to the app as a request header, so the 404
 * page can read the "pencilled address" on the server and render a
 * complete, helpful page before any JavaScript loads.
 * It never redirects or rewrites, so status codes are untouched.
 *
 * API paths are included on purpose: a mistyped /api/whatever also ends up
 * at the dead letter desk, and should show the address that was asked for.
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-lost-path", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg).*)"],
};
