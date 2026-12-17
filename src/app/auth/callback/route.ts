import { NextResponse, type NextRequest } from "next/server"

/**
 * Google sign-in (and email verification links) land here. The proxy (src/proxy.ts) runs first and
 * swaps Neon Auth's one-time verifier for the session cookie; if that fails it adds `?error=`.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const next = params.get("next")
  const safe = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/account"
  if (params.has("error")) {
    return NextResponse.redirect(new URL(`/sign-in?error=callback&next=${encodeURIComponent(safe)}`, request.url))
  }
  return NextResponse.redirect(new URL(safe, request.url))
}
