"use server"

import { eq } from "drizzle-orm"
import { refresh, updateTag } from "next/cache"
import type Stripe from "stripe"
import { z } from "zod"

import { schema, transaction, type Tx } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { CARRIERS } from "@/lib/carriers"
import { formatPrice } from "@/lib/money"
import { allowedTransitions, canRefund, orderStatusLabel } from "@/lib/orders"
import { done, fail, type ActionResult } from "@/server/actions/result"
import { CATALOG_TAG } from "@/server/queries/catalog"
import { deliverEmails, orderEmails, recordOrderEmail } from "@/server/services/emails"
import { restockItems } from "@/server/services/orders"
import { stripe } from "@/server/services/stripe"

/** Every admin action checks the role itself: being on an admin page proves nothing. */
async function adminId(): Promise<string | null> {
  const user = await getCurrentUser()
  return user?.role === "admin" ? user.id : null
}
const NOT_ALLOWED = "Only store admins can do that. Sign in again with an admin account."

/** Locks the order row for the rest of the transaction, so two admins can't race on it. */
async function lockOrder(tx: Tx, orderId: string) {
  const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).for("update")
  return order
}

/**
 * Refunds a card payment through Stripe (test mode) before the refund is recorded. Orders paid with
 * the simulated test payment have no card payment, so they're only recorded. Returns an error to
 * show, or null. The idempotency key makes a retry of the same refund return Stripe's first answer
 * instead of refunding twice.
 */
async function refundCardPayment(
  order: typeof schema.orders.$inferSelect,
  amountCents: number,
  reason: Stripe.RefundCreateParams.Reason
): Promise<string | null> {
  if (!order.stripePaymentIntentId || amountCents <= 0) return null
  const client = stripe()
  if (!client) return "Stripe isn't connected, so this card payment can't be refunded from here."
  try {
    // Orders paid before the store switched to rupees were charged in US dollars; refunding them in
    // rupee cents would ask Stripe for the wrong amount, so those go through the Stripe dashboard.
    const intent = await client.paymentIntents.retrieve(order.stripePaymentIntentId)
    if (intent.currency !== order.currency) {
      return `This order was charged in ${intent.currency.toUpperCase()}, so refund it from the Stripe dashboard instead.`
    }
    await client.refunds.create(
      {
        payment_intent: order.stripePaymentIntentId,
        amount: amountCents,
        reason,
        metadata: { orderId: order.id, orderNumber: order.orderNumber },
      },
      { idempotencyKey: `refund-${order.id}-${order.refundedCents}-${amountCents}` }
    )
    return null
  } catch (error) {
    return `Stripe didn't make the refund: ${error instanceof Error ? error.message : "unknown error"}`
  }
}

/** Closes an unpaid order's Stripe payment page so it can't be paid after the order is cancelled. */
async function closePaymentPage(sessionId: string): Promise<string | null> {
  const client = stripe()
  if (!client) return "Stripe isn't connected, so this order's payment page can't be closed from here."
  try {
    const session = await client.checkout.sessions.retrieve(sessionId)
    if (session.status === "complete") return "The customer has just paid for this order. Reload the page to see it."
    if (session.status === "open") await client.checkout.sessions.expire(sessionId)
    return null
  } catch (error) {
    return `Stripe didn't close the payment page: ${error instanceof Error ? error.message : "unknown error"}`
  }
}

const statusInput = z.discriminatedUnion("status", [
  z.object({
    orderId: z.uuid(),
    status: z.literal("shipped"),
    carrier: z.enum(CARRIERS),
    trackingNumber: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{8,30}$/, "Enter the carrier's tracking number (8 to 30 letters and digits)."),
    note: z.string().trim().max(300).optional(),
  }),
  z.object({
    orderId: z.uuid(),
    status: z.enum(["processing", "delivered", "cancelled"]),
    note: z.string().trim().max(300).optional(),
  }),
])

/**
 * Moves an order one step along its allowed path (lib/orders allowedTransitions), stamps the
 * timeline and queues the matching customer email. Cancelling a paid order refunds it in full and
 * puts the items back in stock.
 */
export async function updateOrderStatus(input: unknown): Promise<ActionResult> {
  const actorId = await adminId()
  if (!actorId) return fail(NOT_ALLOWED)
  const parsed = statusInput.safeParse(input)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the details and try again.")
  const data = parsed.data

  const result = await transaction(async (tx): Promise<ActionResult & { restocked?: boolean; emailId?: string }> => {
    const order = await lockOrder(tx, data.orderId)
    if (!order) return fail("That order no longer exists.")
    if (!allowedTransitions(order.status).includes(data.status)) {
      return fail(`A ${orderStatusLabel[order.status].toLowerCase()} order can't be marked ${orderStatusLabel[data.status].toLowerCase()}.`)
    }

    const now = new Date()
    let note = data.note ?? ""
    let restocked = false
    let emailId: string | undefined
    if (data.status === "shipped") {
      await tx
        .update(schema.orders)
        .set({
          status: "shipped",
          carrier: data.carrier,
          trackingNumber: data.trackingNumber,
          // Sri Lankan couriers have no deep link to a parcel; the number is enough to track it with them.
          trackingUrl: null,
          shippedAt: now,
          updatedAt: now,
        })
        .where(eq(schema.orders.id, order.id))
      note ||= `Shipped with ${data.carrier} · ${data.trackingNumber}`
      emailId = await recordOrderEmail(tx, order, orderEmails.shipped(order, data.carrier, data.trackingNumber))
    } else if (data.status === "delivered") {
      await tx.update(schema.orders).set({ status: "delivered", deliveredAt: now, updatedAt: now }).where(eq(schema.orders.id, order.id))
      note ||= "Delivered"
      emailId = await recordOrderEmail(tx, order, orderEmails.delivered(order))
    } else if (data.status === "cancelled") {
      if (order.status === "pending" && order.stripeCheckoutSessionId) {
        const closeError = await closePaymentPage(order.stripeCheckoutSessionId)
        if (closeError) return fail(closeError)
      }
      const wasPaid = order.paidAt !== null
      const refund = wasPaid ? order.totalCents - order.refundedCents : 0
      const refundError = await refundCardPayment(order, refund, "requested_by_customer")
      if (refundError) return fail(refundError)
      await tx
        .update(schema.orders)
        .set({ status: "cancelled", refundedCents: order.refundedCents + refund, updatedAt: now })
        .where(eq(schema.orders.id, order.id))
      restocked = await restockItems(tx, order.id, actorId, "release")
      note ||= wasPaid ? `Cancelled; ${formatPrice(refund)} refunded and items restocked` : "Cancelled; items restocked"
      if (wasPaid) emailId = await recordOrderEmail(tx, order, orderEmails.refunded(order, refund, true))
    } else {
      await tx.update(schema.orders).set({ status: data.status, updatedAt: now }).where(eq(schema.orders.id, order.id))
      note ||= "Packing your order"
    }
    await tx.insert(schema.orderEvents).values({ orderId: order.id, status: data.status, note, actorId, createdAt: now })
    return { ...done(), restocked, emailId }
  })

  if (!result.ok) return result
  if (result.restocked) updateTag(CATALOG_TAG)
  await deliverEmails([result.emailId])
  refresh()
  return done()
}

const refundInput = z.object({
  orderId: z.uuid(),
  amountCents: z.int().positive(),
  reason: z.enum(["requested_by_customer", "duplicate", "fraudulent"]),
  restock: z.boolean(),
})

const reasonLabel = { requested_by_customer: "requested by the customer", duplicate: "duplicate charge", fraudulent: "fraudulent" }

/**
 * Refunds an order in full or in part: card payments are refunded through Stripe (test mode) first,
 * then the refund is recorded. Items go back in stock only on a full refund (a partial one doesn't
 * say which item came back).
 */
export async function refundOrder(input: unknown): Promise<ActionResult> {
  const actorId = await adminId()
  if (!actorId) return fail(NOT_ALLOWED)
  const parsed = refundInput.safeParse(input)
  if (!parsed.success) return fail("Enter a refund amount in rupees, like 2500 or 2500.50.")
  const { orderId, amountCents, reason, restock } = parsed.data

  const result = await transaction(async (tx): Promise<ActionResult & { restocked?: boolean; emailId?: string }> => {
    const order = await lockOrder(tx, orderId)
    if (!order) return fail("That order no longer exists.")
    if (!canRefund(order.status)) return fail(`A ${orderStatusLabel[order.status].toLowerCase()} order can't be refunded.`)
    const refundable = order.totalCents - order.refundedCents
    if (amountCents > refundable) return fail(`At most ${formatPrice(refundable)} can be refunded.`)

    const refundError = await refundCardPayment(order, amountCents, reason)
    if (refundError) return fail(refundError)

    const full = amountCents === refundable
    const status = full ? "refunded" : "partially_refunded"
    const now = new Date()
    await tx
      .update(schema.orders)
      .set({ status, refundedCents: order.refundedCents + amountCents, updatedAt: now })
      .where(eq(schema.orders.id, order.id))
    const restocked = full && restock ? await restockItems(tx, order.id, actorId, "refund_restock") : false
    await tx.insert(schema.orderEvents).values({
      orderId: order.id,
      status,
      note: `${full ? "Full" : "Partial"} refund of ${formatPrice(amountCents)}${order.stripePaymentIntentId ? " to the card through Stripe" : ""} (${reasonLabel[reason]})${restocked ? "; items restocked" : ""}`,
      actorId,
      createdAt: now,
    })
    const emailId = await recordOrderEmail(tx, order, orderEmails.refunded(order, amountCents))
    return { ...done(), restocked, emailId }
  })

  if (!result.ok) return result
  if (result.restocked) updateTag(CATALOG_TAG)
  await deliverEmails([result.emailId])
  refresh()
  return done()
}

/** Sets a variant's stock to a counted number and logs the difference as a manual adjustment. */
export async function setVariantStock(input: unknown): Promise<ActionResult<{ stock: number }>> {
  const actorId = await adminId()
  if (!actorId) return fail(NOT_ALLOWED)
  const parsed = z.object({ variantId: z.uuid(), stock: z.int().min(0).max(100_000) }).safeParse(input)
  if (!parsed.success) return fail("Stock must be a whole number from 0 to 100,000.")
  const { variantId, stock } = parsed.data

  const result = await transaction(async (tx): Promise<ActionResult<{ stock: number }>> => {
    const [variant] = await tx
      .select({ stock: schema.productVariants.stock })
      .from(schema.productVariants)
      .where(eq(schema.productVariants.id, variantId))
      .for("update")
    if (!variant) return fail("That variant no longer exists.")
    const delta = stock - variant.stock
    if (delta !== 0) {
      await tx.update(schema.productVariants).set({ stock }).where(eq(schema.productVariants.id, variantId))
      await tx.insert(schema.inventoryAdjustments).values({ variantId, delta, reason: "manual", actorId })
    }
    return { ok: true, data: { stock } }
  })
  if (result.ok) updateTag(CATALOG_TAG)
  return result
}
