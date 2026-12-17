"use server"

import { eq, sql } from "drizzle-orm"
import { refresh, updateTag } from "next/cache"
import { z } from "zod"

import { schema, transaction } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { done, fail, type ActionResult } from "@/server/actions/result"
import { CATALOG_TAG, REVIEWS_TAG } from "@/server/queries/catalog"

/**
 * Publishes or hides a review. The product's stored rating average and count move with it in the
 * same transaction, so cards and the product page always agree with the visible reviews.
 */
export async function setReviewStatus(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (user?.role !== "admin") return fail("Only store admins can moderate reviews.")
  const parsed = z.object({ reviewId: z.uuid(), status: z.enum(["published", "hidden"]) }).safeParse(input)
  if (!parsed.success) return fail("That review couldn't be found.")
  const { reviewId, status } = parsed.data

  const result = await transaction(async (tx): Promise<ActionResult> => {
    const [review] = await tx.select().from(schema.reviews).where(eq(schema.reviews.id, reviewId)).for("update")
    if (!review) return fail("That review no longer exists.")
    if (review.status === status) return done()

    await tx.update(schema.reviews).set({ status }).where(eq(schema.reviews.id, reviewId))
    const p = schema.products
    // Add or remove this rating from the running average.
    const sign = status === "published" ? 1 : -1
    await tx
      .update(p)
      .set({
        ratingCount: sql`greatest(${p.ratingCount} + ${sign}, 0)`,
        ratingAvg: sql`case when ${p.ratingCount} + ${sign} <= 0 then 0
          else (${p.ratingAvg} * ${p.ratingCount} + ${sign} * ${review.rating}) / (${p.ratingCount} + ${sign}) end`,
        updatedAt: sql`now()`,
      })
      .where(eq(p.id, review.productId))
    return done()
  })

  if (result.ok) {
    updateTag(REVIEWS_TAG)
    updateTag(CATALOG_TAG)
    refresh()
  }
  return result
}
