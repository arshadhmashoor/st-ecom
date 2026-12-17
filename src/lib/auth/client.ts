"use client"

import { createAuthClient } from "@neon/auth/next"

/** Browser auth client. It talks to this app's /api/auth route, which proxies to Neon Auth. */
export const authClient = createAuthClient()

export type AuthCallError = { code?: string; message?: string; status?: number }
type AuthErrorLike = AuthCallError | null | undefined

const NETWORK_ERROR: AuthCallError = { message: "We couldn't reach the server. Check your connection and try again." }

/**
 * Runs an auth client call and always resolves to `{ data, error }`. The Neon client returns
 * `{ error }` for some failures and throws an AuthHttpError for others (wrong password, bad
 * token…); the thrown error keeps Better Auth's own `code` in `.error`. A throw without an HTTP
 * status is a network failure.
 */
export async function runAuth<T extends { data: unknown; error: unknown }>(
  call: () => Promise<T>,
): Promise<{ data: T["data"] | null; error: AuthCallError | null }> {
  try {
    const { data, error } = await call()
    return { data, error: error ? toAuthError(error) : null }
  } catch (thrown) {
    return { data: null, error: toAuthError(thrown) }
  }
}

function toAuthError(e: unknown): AuthCallError {
  if (!e || typeof e !== "object") return NETWORK_ERROR
  const outer = e as { code?: unknown; message?: unknown; status?: unknown; error?: unknown }
  const body = (outer.error && typeof outer.error === "object" ? outer.error : {}) as Record<string, unknown>
  const status = typeof body.status === "number" ? body.status : typeof outer.status === "number" ? outer.status : undefined
  if (status === undefined) return NETWORK_ERROR
  const code = typeof body.code === "string" ? body.code : typeof outer.code === "string" ? outer.code : undefined
  const message = typeof body.message === "string" ? body.message : typeof outer.message === "string" ? outer.message : undefined
  return { code, message, status }
}

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Try again or reset your password.",
  USER_ALREADY_EXISTS: "An account with this email already exists. Sign in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "An account with this email already exists. Sign in instead.",
  EMAIL_NOT_VERIFIED: "Please verify your email first. We've sent you a link.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters.",
  INVALID_PASSWORD: "Your current password isn't right.",
  INVALID_TOKEN: "This link is invalid or has expired. Request a new one.",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "This account signs in with Google, so it has no password to change.",
  SESSION_EXPIRED: "For your security, sign in again and retry.",
}

/** Turns a Neon Auth / Better Auth error into a sentence for a toast. */
export function authErrorMessage(error: AuthErrorLike, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback
  if (error.status === 429) return "Too many attempts. Wait a minute and try again."
  return (error.code && messages[error.code]) || error.message || fallback
}

/**
 * Where to go after signing in: the `next` query parameter when it is a path on this site (set when
 * a signed-out visitor opens a protected page such as /account or /admin), otherwise the home page.
 */
export function nextPath(fallback = "/") {
  const next = new URLSearchParams(window.location.search).get("next")
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback
}
