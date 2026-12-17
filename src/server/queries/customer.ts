import "server-only"

import { desc, eq } from "drizzle-orm"

import { db, schema } from "@/db"
import type { EmailPreferences } from "@/db/schema"
import type { Address } from "@/lib/types"

export type CustomerProfile = { address?: Address; emailPreferences: EmailPreferences }

const DEFAULT_PREFERENCES: EmailPreferences = { restock: true, newsletter: false }

/** A signed-in customer's saved address and email choices (defaults when nothing is saved yet). */
export async function getCustomerProfile(userId: string): Promise<CustomerProfile> {
  const [row] = await db()
    .select()
    .from(schema.customerProfiles)
    .where(eq(schema.customerProfiles.userId, userId))
    .limit(1)
  return { address: row?.address ?? undefined, emailPreferences: row?.emailPreferences ?? DEFAULT_PREFERENCES }
}

/** Ids of the products on an account's wishlist, most recently saved first. */
export async function getWishlistIds(userId: string): Promise<string[]> {
  const rows = await db()
    .select({ id: schema.wishlistItems.productId })
    .from(schema.wishlistItems)
    .where(eq(schema.wishlistItems.userId, userId))
    .orderBy(desc(schema.wishlistItems.createdAt))
  return rows.map((r) => r.id)
}
