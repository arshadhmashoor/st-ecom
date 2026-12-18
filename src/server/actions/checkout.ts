"use server"

import { randomBytes } from "node:crypto"

import { and, eq, gte, inArray, sql } from "drizzle-orm"
import { revalidateTag, updateTag } from "next/cache"
import { headers } from "next/headers"
import { after } from "next/server"
import type Stripe from "stripe"

import { siteConfig } from "@/config/site"

import { db, schema, transaction } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { checkoutSchema, emailSchema, type CartIssue } from "@/lib/checkout"
import { formatPrice } from "@/lib/money"
import { formatTaxRate, orderTotals, type TaxSettings } from "@/lib/pricing"
import { CATALOG_TAG } from "@/server/queries/catalog"
import { getCurrentTax } from "@/server/queries/settings"
import { deliverEmails, orderEmails, recordOrderEmail } from "@/server/services/emails"
import { cancelPendingOrder, settleStalePendingOrders } from "@/server/services/orders"
import { stripe } from "@/server/services/stripe"

export type PlaceOrderResult =
  | { ok: true; data: { orderNumber: string; token: string; /** Stripe's payment page; absent for a simulated payment. */ paymentUrl?: string } }
  | { ok: false; error: string; issues?: CartIssue[]; tax?: TaxSettings }

/** Orders and Stripe both use the store's currency in lower case: "lkr". */
const CURRENCY = siteConfig.currency.toLowerCase()

/**
 * The largest order that can be placed online (Rs. 10,000,000). Order totals are stored as 32-bit
 * cents, which top out near Rs. 21 million, so this keeps a full cart well inside that.
 */
const MAX_ORDER_CENTS = 1_000_000_000

/** Stock ran out between loading the cart and reserving it; the transaction rolls back. */
class StockConflict extends Error {
  constructor(readonly variantIds: string[]) {
    super("stock conflict")
  }
}

/**
 * Places an order from the shopper's cart. The cart in the browser is only a wish list of variant
 * ids and quantities: prices come from the database, stock is taken with a conditional update so
 * two shoppers can never buy the last unit twice, and the order, its line snapshots, stock log,
 * timeline and confirmation email are written in one transaction.
 *
 * Tax follows the admin's setting (off unless turned on), read fresh here rather than from the
 * page, so the amount charged always matches the current setting.
 *
 * With Stripe connected (test mode), the order is saved as "pending" and the shopper is sent to
 * Stripe Checkout to pay; services/orders marks it paid when they return or Stripe's webhook
 * arrives, or cancels it and restocks if they don't pay. Without Stripe keys the order is marked
 * paid by a simulated test payment, and no card details are collected.
 */
export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const parsed = checkoutSchema.safeParse(input)
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your details and try again.",
    }
  const { address, shippingMethod, saveAddress, expectedTotalCents } = parsed.data

  const user = await getCurrentUser()
  const email = user?.email ?? parsed.data.email ?? ""
  if (!user && !emailSchema.safeParse(email).success) return { ok: false, error: "Enter a valid email address." }

  // One line per variant, locked in a fixed order so concurrent checkouts can't deadlock.
  const quantities = new Map<string, { quantity: number; seenPriceCents: number }>()
  for (const l of parsed.data.lines) {
    const prev = quantities.get(l.variantId)
    quantities.set(l.variantId, {
      quantity: (prev?.quantity ?? 0) + l.quantity,
      seenPriceCents: l.unitPriceCents,
    })
  }
  const ids = [...quantities.keys()].sort()

  /* Price the cart from the database. */
  const v = schema.productVariants
  const p = schema.products
  const [rows, tax] = await Promise.all([
    db()
      .select({
        variantId: v.id,
        sku: v.sku,
        variantName: v.name,
        variantPriceCents: v.priceCents,
        stock: v.stock,
        productId: p.id,
        productName: p.name,
        slug: p.slug,
        status: p.status,
        basePriceCents: p.basePriceCents,
        image: sql<string>`coalesce((select m.url from product_media m where m.product_id = ${p.id} order by m.sort_order limit 1), '')`,
      })
      .from(v)
      .innerJoin(p, eq(p.id, v.productId))
      .where(inArray(v.id, ids)),
    getCurrentTax(),
  ])
  const byId = new Map(rows.map((r) => [r.variantId, r]))
  const label = (r: (typeof rows)[number]) =>
    r.variantName === "Default" ? r.productName : `${r.productName} (${r.variantName})`

  const issues: CartIssue[] = []
  for (const id of ids) {
    const r = byId.get(id)
    const { quantity, seenPriceCents } = quantities.get(id)!
    if (!r || r.status !== "active") {
      issues.push({
        variantId: id,
        name: r ? label(r) : "An item",
        kind: "unavailable",
      })
      continue
    }
    const unit = r.variantPriceCents ?? r.basePriceCents
    if (r.stock < quantity)
      issues.push({
        variantId: id,
        name: label(r),
        kind: "stock",
        available: r.stock,
      })
    else if (unit !== seenPriceCents)
      issues.push({
        variantId: id,
        name: label(r),
        kind: "price",
        unitPriceCents: unit,
      })
  }
  if (issues.length)
    return {
      ok: false,
      error: "Your cart changed. Review it and place the order again.",
      issues,
    }

  const items = ids.map((id, i) => {
    const r = byId.get(id)!
    return {
      r,
      quantity: quantities.get(id)!.quantity,
      unitPriceCents: r.variantPriceCents ?? r.basePriceCents,
      sortOrder: i,
    }
  })
  const totals = orderTotals(
    items.reduce((s, it) => s + it.unitPriceCents * it.quantity, 0),
    shippingMethod,
    tax,
  )
  // Prices matched, so a different total means the tax setting changed while the page was open.
  if (totals.totalCents !== expectedTotalCents) {
    return {
      ok: false,
      error: `The order total is now ${formatPrice(totals.totalCents)} because the store's tax setting changed. Review it and place the order again.`,
      tax,
    }
  }
  if (totals.totalCents > MAX_ORDER_CENTS) {
    return {
      ok: false,
      error: `Online orders are limited to ${formatPrice(MAX_ORDER_CENTS)}. Split this one into smaller orders, or contact us for a bulk order.`,
    }
  }
  const token = randomBytes(18).toString("base64url")
  const client = stripe()

  try {
    const { orderId, orderNumber, emailId } = await transaction(async (tx) => {
      /* Take the stock; any line that can't be covered any more aborts the whole order. */
      const short: string[] = []
      for (const it of items) {
        const [taken] = await tx
          .update(v)
          .set({ stock: sql`${v.stock} - ${it.quantity}` })
          .where(and(eq(v.id, it.r.variantId), gte(v.stock, it.quantity)))
          .returning({ id: v.id })
        if (!taken) short.push(it.r.variantId)
      }
      if (short.length) throw new StockConflict(short)

      const { rows: seq } = await tx.execute<{ n: string }>(sql`select nextval('order_number_seq')::text as n`)
      const now = Date.now()
      const [order] = await tx
        .insert(schema.orders)
        .values({
          orderNumber: `CR-${seq[0].n}`,
          userId: user?.id ?? null,
          email,
          customerName: address.name,
          status: client ? "pending" : "paid",
          ...totals,
          currency: CURRENCY,
          shippingMethod,
          shippingAddress: address,
          accessToken: token,
          createdAt: new Date(now),
          updatedAt: new Date(now),
          paidAt: client ? null : new Date(now),
        })
        .returning({
          id: schema.orders.id,
          orderNumber: schema.orders.orderNumber,
        })

      await tx.insert(schema.orderItems).values(
        items.map((it) => ({
          orderId: order.id,
          productId: it.r.productId,
          variantId: it.r.variantId,
          productSlug: it.r.slug,
          productName: it.r.productName,
          variantName: it.r.variantName,
          sku: it.r.sku,
          imageUrl: it.r.image,
          unitPriceCents: it.unitPriceCents,
          quantity: it.quantity,
          sortOrder: it.sortOrder,
        })),
      )
      await tx.insert(schema.inventoryAdjustments).values(
        items.map((it) => ({
          variantId: it.r.variantId,
          delta: -it.quantity,
          reason: "sale" as const,
          orderId: order.id,
          actorId: user?.id ?? null,
        })),
      )
      await tx.insert(schema.orderEvents).values([
        {
          orderId: order.id,
          status: "pending" as const,
          note: client ? "Checkout started; waiting for payment on Stripe" : "Checkout started",
          createdAt: new Date(now),
        },
        ...(client
          ? []
          : [
              {
                orderId: order.id,
                status: "paid" as const,
                note: "Test payment approved (demo checkout: no card was charged)",
                createdAt: new Date(now + 1),
              },
            ]),
      ])
      const ref = {
        id: order.id,
        orderNumber: order.orderNumber,
        email,
        customerName: address.name,
        userId: user?.id ?? null,
      }
      // With Stripe, the confirmation is sent once the payment goes through.
      const emailId = client
        ? undefined
        : await recordOrderEmail(tx, ref, orderEmails.confirmation({ ...ref, totalCents: totals.totalCents }))

      if (user && saveAddress) {
        await tx
          .insert(schema.customerProfiles)
          .values({ userId: user.id, address })
          .onConflictDoUpdate({
            target: schema.customerProfiles.userId,
            set: { address, updatedAt: sql`now()` },
          })
      }
      return { orderId: order.id, orderNumber: order.orderNumber, emailId }
    })

    // Stock changed: product pages and cards show the new levels.
    updateTag(CATALOG_TAG)

    if (!client) {
      // The order is saved; the confirmation goes out now (only to the store owner's inbox in the sandbox).
      await deliverEmails([emailId])
      return { ok: true, data: { orderNumber, token } }
    }

    // Tidy up earlier checkouts that were never paid, after this response is sent.
    after(async () => {
      if (await settleStalePendingOrders()) revalidateTag(CATALOG_TAG, "max")
    })
    try {
      const session = await createPaymentPage(client, {
        orderId,
        orderNumber,
        token,
        email,
        items,
        totals,
        shippingMethod,
        taxLabel: `Tax (${formatTaxRate(tax.rateBps)})`,
      })
      await db()
        .update(schema.orders)
        .set({ stripeCheckoutSessionId: session.id })
        .where(eq(schema.orders.id, orderId))
      return { ok: true, data: { orderNumber, token, paymentUrl: session.url! } }
    } catch (error) {
      console.error(`[checkout] couldn't open Stripe Checkout for ${orderNumber}`, error)
      if (await cancelPendingOrder(orderId, "Couldn't open the payment page; items restocked")) updateTag(CATALOG_TAG)
      return { ok: false, error: "We couldn't open the secure payment page. Nothing was charged; please try again." }
    }
  } catch (error) {
    if (!(error instanceof StockConflict)) throw error
    const left = await db().select({ id: v.id, stock: v.stock }).from(v).where(inArray(v.id, error.variantIds))
    const stockById = new Map(left.map((l) => [l.id, l.stock]))
    return {
      ok: false,
      error: "Some items just sold out. Review your cart and place the order again.",
      issues: error.variantIds.map((id) => ({
        variantId: id,
        name: label(byId.get(id)!),
        kind: "stock" as const,
        available: stockById.get(id) ?? 0,
      })),
    }
  }
}

/** The site's address as this shopper reached it (Next checks a Server Action's origin against the host). */
async function requestOrigin() {
  const origin = (await headers()).get("origin")
  return origin && /^https?:\/\/[^/]+$/.test(origin) ? origin : siteConfig.url
}

/**
 * Opens a Stripe Checkout Session for a pending order: one line per item at the price just checked,
 * the chosen delivery as the shipping rate, and tax (when the admin charges it) as its own line, so
 * Stripe's total matches the order's to the cent. The page expires after 31 minutes, which cancels
 * the order and puts the stock back.
 */
async function createPaymentPage(
  client: Stripe,
  o: {
    orderId: string
    orderNumber: string
    token: string
    email: string
    items: { r: { productName: string; variantName: string; image: string }; quantity: number; unitPriceCents: number }[]
    totals: { shippingCents: number; taxCents: number; totalCents: number }
    shippingMethod: (typeof siteConfig.shipping.options)[number]["id"]
    taxLabel: string
  }
) {
  const origin = await requestOrigin()
  // Stripe shows product photos only from public https addresses (not from localhost).
  const images = (url: string) => {
    const absolute = url ? new URL(url, origin).toString() : ""
    return absolute.startsWith("https://") ? [absolute] : undefined
  }
  const option = siteConfig.shipping.options.find((x) => x.id === o.shippingMethod)!
  const metadata = { orderId: o.orderId, orderNumber: o.orderNumber }

  const session = await client.checkout.sessions.create(
    {
      mode: "payment",
      customer_email: o.email,
      client_reference_id: o.orderId,
      metadata,
      payment_intent_data: { description: `${siteConfig.name} order ${o.orderNumber}`, metadata },
      // A Sri Lankan store: charge in rupees rather than converting to the shopper's local currency.
      adaptive_pricing: { enabled: false },
      line_items: [
        ...o.items.map((it) => ({
          quantity: it.quantity,
          price_data: {
            currency: CURRENCY,
            unit_amount: it.unitPriceCents,
            product_data: {
              name: it.r.productName,
              ...(it.r.variantName !== "Default" && { description: it.r.variantName }),
              ...(images(it.r.image) && { images: images(it.r.image) }),
            },
          },
        })),
        ...(o.totals.taxCents > 0
          ? [{ quantity: 1, price_data: { currency: CURRENCY, unit_amount: o.totals.taxCents, product_data: { name: o.taxLabel } } }]
          : []),
      ],
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            fixed_amount: { amount: o.totals.shippingCents, currency: CURRENCY },
            display_name: o.totals.shippingCents ? `${option.label} shipping` : `Free ${option.label.toLowerCase()} shipping`,
            delivery_estimate: {
              minimum: { unit: "business_day", value: option.minDays },
              maximum: { unit: "business_day", value: option.maxDays },
            },
          },
        },
      ],
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      success_url: `${origin}/api/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/api/checkout/cancel?order=${encodeURIComponent(o.orderNumber)}&token=${encodeURIComponent(o.token)}`,
    },
    { idempotencyKey: `checkout-session-${o.orderId}` }
  )
  if (session.amount_total !== o.totals.totalCents) {
    console.error(`[checkout] Stripe total ${session.amount_total} differs from order total ${o.totals.totalCents} for ${o.orderNumber}`)
  }
  if (!session.url) throw new Error("Stripe returned no payment page address")
  return session
}
