"use server"

import { and, eq } from "drizzle-orm"
import { z } from "zod"

import { db, schema } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { fail, ok, pgCode, type ActionResult } from "@/server/actions/result"

/** Saves or removes a product for the signed-in account. Guests are asked to sign in first. */
export async function setWishlisted(input: unknown): Promise<ActionResult<{ saved: boolean }>> {
  const user = await getCurrentUser()
  if (!user) return fail("signin")
  const parsed = z.object({ productId: z.uuid(), saved: z.boolean() }).safeParse(input)
  if (!parsed.success) return fail("That product couldn't be found.")
  const { productId, saved } = parsed.data

  if (!saved) {
    await db()
      .delete(schema.wishlistItems)
      .where(and(eq(schema.wishlistItems.userId, user.id), eq(schema.wishlistItems.productId, productId)))
    return ok({ saved: false })
  }
  try {
    await db().insert(schema.wishlistItems).values({ userId: user.id, productId }).onConflictDoNothing()
  } catch (error) {
    // 23503: the product was deleted in the meantime.
    if (pgCode(error) === "23503") return fail("That product is no longer available.")
    throw error
  }
  return ok({ saved: true })
}
