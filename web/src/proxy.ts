import { type NextRequest, NextResponse } from "next/server";

/*
 * Quick login check before a page is sent (Next.js 16 "Proxy", formerly
 * Middleware). It only looks at Frappe's `sid` cookie: no cookie, or the value
 * "Guest" (what Frappe sets for visitors), means "not logged in", so the
 * visitor goes to /login and comes back afterwards.
 *
 * It is a shortcut, not the security: a cookie can be expired. The app frame
 * asks Frappe who is logged in (get_session_info) and sends guests to /login
 * too, and Frappe checks permissions on every API call.
 *
 * Only Next.js pages reach this code: Caddy sends /api, /assets, /files and
 * /desk straight to Frappe.
 */

/** Pages anyone may open. */
const PUBLIC_PATHS = ["/login", "/design-system"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return NextResponse.next();

  const sid = request.cookies.get("sid")?.value;
  if (sid && sid !== "Guest") return NextResponse.next();

  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("redirect-to", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Skip Next.js's own files and dev tools (/_next/..., /__nextjs_...) and the favicon.
  matcher: ["/((?!_next/|__nextjs|favicon.ico).*)"],
};
