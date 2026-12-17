import type { NextRequest } from "next/server"

import { auth } from "@/lib/auth/server"

const neonAuth = auth.middleware({ loginUrl: "/sign-in" })

/**
 * Sends signed-out visitors from /account and /admin to the sign-in page and refreshes sessions.
 * At /auth/callback (public) it finishes Google sign-in by swapping the one-time verifier for the
 * session cookie. It is only a first gate: pages and data functions check the session again
 * (src/lib/auth/session.ts), and the admin role is checked there.
 */
export default async function proxy(request: NextRequest) {
  const response = await neonAuth(request)
  const location = response.headers.get("location")
  if (location) {
    const target = new URL(location, request.url)
    // Remember where the visitor was going so sign-in can send them back.
    if (target.origin === request.nextUrl.origin && target.pathname === "/sign-in") {
      target.search = ""
      target.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search)
      response.headers.set("location", target.toString())
    }
  }
  return response
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*", "/auth/callback"],
}
