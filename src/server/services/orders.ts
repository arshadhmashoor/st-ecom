import "server-only"

import { and, eq, lt, sql } from "drizzle-orm"
import type Stripe from "stripe"

import { db, schema, transaction, type Tx } from "@/db"
import { deliverEmails, orderEmails, recordOrderEmail } from "@/server/services/emails"
import { cardLabel, stripe } from "@/server/services/stripe"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * An order's payment lifecycle with Stripe Checkout. Checkout takes the stock and saves the order as
 * "pending"; the shopper pays on Stripe's page; then whichever arrives first (the shopper coming back
 * through the return link, or Stripe's webhook) marks it paid. An abandoned or cancelled payment
 * cancels the order and puts the stock back. Every step is a conditional update on the order's
 * status, so running it twice changes nothing.
 */

/** Puts an order's items back in stock and logs each change. Returns whether anything was restocked. */
export async function restockItems(
  tx: Tx,
  orderId: string,
  actorId: string | null,
  reason: "release" | "refund_restock"
) {
  const items = await tx
    .select({ variantId: schema.orderItems.variantId, quantity: schema.orderItems.quantity })
    .from(schema.orderItems)
    .where(eq(schema.orderItems.orderId, orderId))
  const live = items.filter((i): i is { variantId: string; quantity: number } => !!i.variantId)
  for (const i of live) {
    await tx
      .update(schema.productVariants)
      .set({ stock: sql`${schema.productVariants.stock} + ${i.quantity}` })
      .where(eq(schema.productVariants.id, i.variantId))
    await tx.insert(schema.inventoryAdjustments).values({ variantId: i.variantId, delta: i.quantity, reason, orderId, actorId })
  }
  return live.length > 0
}

/** Marks a pending order paid, records the timeline and sends the confirmation. False if it wasn't pending. */
export async function markOrderPaid(orderId: string, payment: { paymentIntentId: string | null; card: string | null }) {
  const emailId = await transaction(async (tx) => {
    const now = new Date()
    const [order] = await tx
      .update(schema.orders)
      .set({ status: "paid", paidAt: now, updatedAt: now, stripePaymentIntentId: payment.paymentIntentId })
      .where(and(eq(schema.orders.id, orderId), eq(schema.orders.status, "pending")))
      .returning()
    if (!order) return null
    await tx.insert(schema.orderEvents).values({
      orderId,
      status: "paid",
      note: `Paid ${payment.card ? `with ${payment.card}` : "by card"} through Stripe (test mode)`,
      createdAt: now,
    })
    return recordOrderEmail(tx, order, orderEmails.confirmation(order))
  })
  if (emailId) await deliverEmails([emailId])
  return !!emailId
}

/** Cancels a pending order and puts its stock back. False if it wasn't pending (already paid or cancelled). */
export async function cancelPendingOrder(orderId: string, note: string) {
  return transaction(async (tx) => {
    const now = new Date()
    const [order] = await tx
      .update(schema.orders)
      .set({ status: "cancelled", updatedAt: now })
      .where(and(eq(schema.orders.id, orderId), eq(schema.orders.status, "pending")))
      .returning({ id: schema.orders.id })
    if (!order) return false
    await restockItems(tx, orderId, null, "release")
    await tx.insert(schema.orderEvents).values({ orderId, status: "cancelled", note, createdAt: now })
    return true
  })
}

export type SessionOutcome = { orderId: string | null; paid: boolean; released: boolean }

/** Applies a Checkout Session's state to its order: paid → mark paid, expired → cancel and restock. */
export async function syncCheckoutSession(session: Stripe.Checkout.Session): Promise<SessionOutcome> {
  const orderId = session.metadata?.orderId ?? session.client_reference_id ?? null
  // The sandbox notifies about every Checkout Session on the account; only ours carry an order id.
  if (!orderId || !UUID.test(orderId)) return { orderId: null, paid: false, released: false }

  if (session.status === "complete" && session.payment_status === "paid") {
    const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null)
    let card: string | null = null
    const client = stripe()
    if (client && paymentIntentId) {
      try {
        const intent = await client.paymentIntents.retrieve(paymentIntentId, { expand: ["latest_charge"] })
        card = cardLabel(intent.latest_charge)
      } catch {
        // The card's name is only for the timeline; the payment itself is confirmed.
      }
    }
    await markOrderPaid(orderId, { paymentIntentId, card })
    return { orderId, paid: true, released: false }
  }
  if (session.status === "expired") {
    const released = await cancelPendingOrder(orderId, "Payment wasn't completed in time; items restocked")
    return { orderId, paid: false, released }
  }
  return { orderId, paid: false, released: false }
}

/**
 * Settles pending orders whose payment page should have closed by now (Checkout Sessions last 30
 * minutes), for when neither the return link nor a webhook arrived, e.g. locally without the Stripe
 * CLI. Best-effort; returns whether any stock was released.
 */
export async function settleStalePendingOrders(): Promise<boolean> {
  const client = stripe()
  const cutoff = new Date(Date.now() - 35 * 60_000)
  const stale = await db()
    .select({ id: schema.orders.id, sessionId: schema.orders.stripeCheckoutSessionId })
    .from(schema.orders)
    .where(and(eq(schema.orders.status, "pending"), lt(schema.orders.createdAt, cutoff)))
    .limit(10)
  let released = false
  for (const order of stale) {
    try {
      if (!order.sessionId) {
        // The payment page was never opened (creating it failed), so nothing can be paid.
        released = (await cancelPendingOrder(order.id, "Payment never started; items restocked")) || released
      } else if (client) {
        const session = await client.checkout.sessions.retrieve(order.sessionId)
        released = (await syncCheckoutSession(session)).released || released
      }
    } catch (error) {
      console.error(`[orders] settling ${order.id} failed`, error)
    }
  }
  return released
}

/** The order a shopper's secret link points at, for the payment return and cancel links. */
export async function findOrderByToken(orderNumber: string, token: string) {
  const [order] = await db()
    .select({
      id: schema.orders.id,
      orderNumber: schema.orders.orderNumber,
      accessToken: schema.orders.accessToken,
      status: schema.orders.status,
      sessionId: schema.orders.stripeCheckoutSessionId,
    })
    .from(schema.orders)
    .where(and(eq(schema.orders.orderNumber, orderNumber), eq(schema.orders.accessToken, token)))
  return order
}

/** Where the shopper goes after paying: the order number and its secret link token. */
export async function findOrderLink(orderId: string) {
  const [order] = await db()
    .select({ orderNumber: schema.orders.orderNumber, accessToken: schema.orders.accessToken })
    .from(schema.orders)
    .where(eq(schema.orders.id, orderId))
  return order
}
