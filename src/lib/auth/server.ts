import { createNeonAuth } from "@neon/auth/next/server"

/**
 * Neon Auth (managed Better Auth): the API route handler, the proxy and server-side session reads.
 * NEON_AUTH_COOKIE_SECRET must be set at build time as well as at runtime (32+ characters).
 * Not marked server-only because src/proxy.ts imports it; nothing here is exposed to the browser.
 */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
})
