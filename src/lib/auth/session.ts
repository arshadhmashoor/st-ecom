import "server-only"

import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { cache } from "react"

import { auth } from "@/lib/auth/server"

export type Role = "customer" | "admin"

/** The signed-in user, trimmed to what pages need. */
export type SessionUser = {
  id: string
  name: string
  email: string
  image: string | null
  emailVerified: boolean
  role: Role
  createdAt: string
}

/** Neon Auth's session cookie. Without it there is no session, so no network call is needed. */
const SESSION_COOKIE = "__Secure-neon-auth.session_token"

/** Admins are the emails listed in ADMIN_EMAILS (comma-separated). */
export function isAdminEmail(email: string) {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase())
}

/**
 * Reads the session from the request cookies (Neon Auth validates a signed cookie cache first and
 * only calls its API when that has expired). Reads cookies, so render callers inside <Suspense>.
 * Deduplicated per request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies()
  if (!jar.getAll().some((c) => c.name.startsWith(SESSION_COOKIE))) return null

  const { data } = await auth.getSession()
  const user = data?.user
  if (!user) return null

  const role: Role = isAdminEmail(user.email) ? "admin" : "customer"
  return {
    id: user.id,
    name: user.name?.trim() || user.email.split("@")[0],
    email: user.email,
    image: user.image ?? null,
    emailVerified: user.emailVerified,
    role,
    createdAt: new Date(user.createdAt).toISOString(),
  }
})

/** For pages that need a signed-in user. The proxy already redirects; this is the second check. */
export async function requireUser(from = "/account"): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(from)}`)
  return user
}

/**
 * For admin pages and every admin data function. Admins are the emails in ADMIN_EMAILS;
 * anyone else gets a 404 so the admin area stays invisible.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin")
  if (user.role !== "admin") notFound()
  return user
}
