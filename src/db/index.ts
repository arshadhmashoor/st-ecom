/**
 * Database access. Reads go over Neon's HTTP driver (one round trip per query, nothing to close);
 * writes that must be atomic run in `transaction()`, which opens a WebSocket pool for the call.
 *
 * Not marked server-only so the seed script (plain Node) can use it; every importer in the app is.
 */
import { neon, Pool } from "@neondatabase/serverless"
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http"
import { drizzle as drizzlePool, type NeonDatabase } from "drizzle-orm/neon-serverless"

import * as schema from "./schema"

function databaseUrl() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")
  return url
}

let http: ReturnType<typeof createHttp> | undefined
const createHttp = () => drizzleHttp({ client: neon(databaseUrl()), schema })

/** The shared HTTP client, created on first use. */
export function db() {
  http ??= createHttp()
  return http
}

export type Tx = Parameters<Parameters<NeonDatabase<typeof schema>["transaction"]>[0]>[0]

/**
 * Runs `fn` in one Postgres transaction. A pool per call keeps this safe on serverless functions,
 * where a connection must not outlive the request.
 */
export async function transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const pool = new Pool({ connectionString: databaseUrl() })
  try {
    return await drizzlePool({ client: pool, schema }).transaction(fn)
  } finally {
    await pool.end()
  }
}

export { schema }
