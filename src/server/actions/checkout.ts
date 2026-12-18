"use server"

import { randomBytes } from "node:crypto"

import { and, eq, gte, inArray, sql } from "drizzle-orm"
import { updateTag } from "next/cache"

import { db, schema, transaction } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { checkoutSchema, emailSchema, type CartIssue } from "@/lib/checkout"
import { formatPrice } from "@/lib/money"
import { orderTotals, type TaxSettings } from "@/lib/pricing"
import { CATALOG_TAG } from "@/server/queries/catalog"
import { getCurrentTax } from "@/server/queries/settings"
import { deliverEmails, orderEmails, recordOrderEmail } from "@/server/services/emails"

export type PlaceOrderResult =
  | { ok: true; data: { orderNumber: string; token: string } }
  | { ok: false; error: string; issues?: CartIssue[]; tax?: TaxSettings }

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
 * Payments run in test mode without Stripe keys: the order is marked paid by a simulated payment
 * and no card details are ever collected.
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
  const token = randomBytes(18).toString("base64url")

  try {
    const { orderNumber, emailId } = await transaction(async (tx) => {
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
          status: "paid",
          ...totals,
          shippingMethod,
          shippingAddress: address,
          accessToken: token,
          createdAt: new Date(now),
          updatedAt: new Date(now),
          paidAt: new Date(now),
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
          status: "pending",
          note: "Checkout started",
          createdAt: new Date(now),
        },
        {
          orderId: order.id,
          status: "paid",
          note: "Test payment approved (demo checkout: no card was charged)",
          createdAt: new Date(now + 1),
        },
      ])
      const ref = {
        id: order.id,
        orderNumber: order.orderNumber,
        email,
        customerName: address.name,
        userId: user?.id ?? null,
      }
      const emailId = await recordOrderEmail(tx, ref, orderEmails.confirmation({ ...ref, totalCents: totals.totalCents }))

      if (user && saveAddress) {
        await tx
          .insert(schema.customerProfiles)
          .values({ userId: user.id, address })
          .onConflictDoUpdate({
            target: schema.customerProfiles.userId,
            set: { address, updatedAt: sql`now()` },
          })
      }
      return { orderNumber: order.orderNumber, emailId }
    })

    // Stock changed: product pages and cards show the new levels.
    updateTag(CATALOG_TAG)
    // The order is saved; the confirmation goes out now (only to the store owner's inbox in the sandbox).
    await deliverEmails([emailId])
    return { ok: true, data: { orderNumber, token } }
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
