"use server"

import { and, eq, inArray, sql } from "drizzle-orm"
import { updateTag } from "next/cache"
import { z } from "zod"

import { db, schema, transaction } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { done, fail, pgCode, type ActionResult } from "@/server/actions/result"
import { CATALOG_TAG, REVIEWS_TAG } from "@/server/queries/catalog"

/** Orders that count as a purchase: paid and not fully refunded or cancelled. */
const PURCHASED = ["paid", "processing", "shipped", "delivered", "partially_refunded"] as const

export type ReviewEligibility = "signin" | "not-buyer" | "reviewed" | "eligible"

const productInput = z.object({ productId: z.uuid() })

async function hasBought(userId: string, productId: string) {
  const [row] = await db()
    .select({ one: sql<number>`1` })
    .from(schema.orderItems)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
    .where(
      and(
        eq(schema.orders.userId, userId),
        eq(schema.orderItems.productId, productId),
        inArray(schema.orders.status, [...PURCHASED])
      )
    )
    .limit(1)
  return !!row
}

async function hasReviewed(userId: string, productId: string) {
  const [row] = await db()
    .select({ id: schema.reviews.id })
    .from(schema.reviews)
    .where(and(eq(schema.reviews.userId, userId), eq(schema.reviews.productId, productId)))
    .limit(1)
  return !!row
}

/** Whether the visitor can review this product, checked when they open the review form. */
export async function getReviewEligibility(input: unknown): Promise<ActionResult<ReviewEligibility>> {
  const parsed = productInput.safeParse(input)
  if (!parsed.success) return fail("That product couldn't be found.")
  const user = await getCurrentUser()
  if (!user) return { ok: true, data: "signin" }
  const { productId } = parsed.data
  const [bought, reviewed] = await Promise.all([hasBought(user.id, productId), hasReviewed(user.id, productId)])
  return { ok: true, data: reviewed ? "reviewed" : bought ? "eligible" : "not-buyer" }
}

const reviewInput = productInput.extend({
  rating: z.number().int().min(1, "Choose a star rating.").max(5),
  title: z.string().trim().min(3, "Give your review a short title.").max(80, "Keep the title under 80 characters."),
  body: z
    .string()
    .trim()
    .min(20, "Tell us a little more (20 characters or more).")
    .max(2000, "Keep it under 2,000 characters."),
})

/** "Abdul Rahman" → "Abdul R.": reviews show a first name and an initial. */
function publicName(name: string) {
  const [first, ...rest] = name.trim().split(/\s+/)
  const last = rest.at(-1)
  return last ? `${first} ${last[0].toUpperCase()}.` : first
}

/**
 * Posts a verified-purchase review and adds it to the product's rating in the same transaction.
 * One review per customer per product.
 */
export async function submitReview(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return fail("Sign in to write a review.")
  const parsed = reviewInput.safeParse(input)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check your review and try again.")
  const { productId, rating, title, body } = parsed.data

  if (!(await hasBought(user.id, productId))) return fail("Reviews are open to customers who bought this product.")

  try {
    await transaction(async (tx) => {
      await tx.insert(schema.reviews).values({
        productId,
        userId: user.id,
        authorName: publicName(user.name),
        rating,
        title,
        body,
        status: "published",
        verified: true,
      })
      const p = schema.products
      await tx
        .update(p)
        .set({
          ratingAvg: sql`(${p.ratingAvg} * ${p.ratingCount} + ${rating}) / (${p.ratingCount} + 1)`,
          ratingCount: sql`${p.ratingCount} + 1`,
          updatedAt: sql`now()`,
        })
        .where(eq(p.id, productId))
    })
  } catch (error) {
    if (pgCode(error) === "23505") return fail("You've already reviewed this product.")
    throw error
  }

  updateTag(REVIEWS_TAG)
  updateTag(CATALOG_TAG)
  return done()
}
