import "server-only"

import { neon, type NeonQueryFunction } from "@neondatabase/serverless"

let client: NeonQueryFunction<false, false> | undefined

/**
 * Neon Postgres over HTTP, created on first use so builds without DATABASE_URL (previews) still
 * pass. Drizzle replaces direct SQL when the catalog moves into the database (PLAN.md §4).
 */
export function db() {
  if (!client) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error("DATABASE_URL is not set")
    client = neon(url)
  }
  return client
}
