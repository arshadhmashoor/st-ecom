import "server-only"

import { eq } from "drizzle-orm"
import { cacheLife, cacheTag } from "next/cache"

import { db, schema } from "@/db"
import { requireAdmin } from "@/lib/auth/session"
import { NO_TAX, type TaxSettings } from "@/lib/pricing"

/** Cache tag for store settings; saving them calls updateTag(SETTINGS_TAG). */
export const SETTINGS_TAG = "settings"

async function readSettings() {
  const [row] = await db().select().from(schema.storeSettings).where(eq(schema.storeSettings.id, 1))
  return row
}

/** The tax setting straight from the database: what checkout charges. */
export async function getCurrentTax(): Promise<TaxSettings> {
  const row = await readSettings()
  return row ? { enabled: row.taxEnabled, rateBps: row.taxRateBps } : NO_TAX
}

/** The tax setting for display in the header, cart and checkout pages (cached until it's saved). */
export async function getTaxSettings(): Promise<TaxSettings> {
  "use cache"
  cacheTag(SETTINGS_TAG)
  cacheLife("hours")
  return getCurrentTax()
}

/** The settings page: current values and when they last changed. */
export async function getAdminSettings(): Promise<TaxSettings & { updatedAt?: string }> {
  await requireAdmin()
  const row = await readSettings()
  return row
    ? { enabled: row.taxEnabled, rateBps: row.taxRateBps, updatedAt: row.updatedAt.toISOString() }
    : NO_TAX
}
