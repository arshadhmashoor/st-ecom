import "server-only"

import { and, count, desc, eq, ilike, inArray, isNull, or, sql, type SQL } from "drizzle-orm"
import { cacheLife } from "next/cache"

import { db, schema } from "@/db"
import { requireAdmin } from "@/lib/auth/session"
import { PAID_STATUSES } from "@/lib/orders"
import type { Customer, EmailLogEntry, Order, OrderStatus } from "@/lib/types"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Ids come from URLs; anything that isn't a uuid can't match (and would be a Postgres error). */
export const isUuid = (id: string) => UUID.test(id)

function findOrders(where: SQL | undefined, page?: { limit: number; offset: number }) {
  return db().query.orders.findMany({
    where,
    with: {
      items: { orderBy: (i, { asc }) => [asc(i.sortOrder)] },
      events: { orderBy: (e, { asc }) => [asc(e.createdAt)] },
    },
    orderBy: (o, { desc }) => [desc(o.createdAt)],
    ...page,
  })
}

type OrderRow = Awaited<ReturnType<typeof findOrders>>[number]

const iso = (d: Date | null) => d?.toISOString()

export function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    orderNumber: row.orderNumber,
    customerId: row.userId ?? undefined,
    email: row.email,
    customerName: row.customerName,
    status: row.status,
    items: row.items.map((i) => ({
      productId: i.productId ?? "",
      productSlug: i.productSlug,
      variantId: i.variantId ?? "",
      productName: i.productName,
      variantName: i.variantName,
      sku: i.sku,
      imageUrl: i.imageUrl,
      unitPriceCents: i.unitPriceCents,
      quantity: i.quantity,
    })),
    subtotalCents: row.subtotalCents,
    shippingCents: row.shippingCents,
    taxCents: row.taxCents,
    totalCents: row.totalCents,
    refundedCents: row.refundedCents,
    shippingMethod: row.shippingMethod,
    shippingAddress: row.shippingAddress ?? undefined,
    carrier: row.carrier ?? undefined,
    trackingNumber: row.trackingNumber ?? undefined,
    trackingUrl: row.trackingUrl ?? undefined,
    accessToken: row.accessToken,
    stripePaymentIntentId: row.stripePaymentIntentId ?? undefined,
    createdAt: row.createdAt.toISOString(),
    paidAt: iso(row.paidAt),
    shippedAt: iso(row.shippedAt),
    deliveredAt: iso(row.deliveredAt),
    events: row.events.map((e) => ({ status: e.status, note: e.note, createdAt: e.createdAt.toISOString() })),
  }
}

/* Customer-facing */

/** A signed-in account's orders, newest first. */
export async function getAccountOrders(userId: string): Promise<Order[]> {
  return (await findOrders(eq(schema.orders.userId, userId))).map(toOrder)
}

/** One order from the account's history, or undefined when it isn't theirs. */
export async function getAccountOrder(userId: string, orderNumber: string): Promise<Order | undefined> {
  const [row] = await findOrders(
    and(eq(schema.orders.userId, userId), eq(schema.orders.orderNumber, orderNumber.toUpperCase()))
  )
  return row ? toOrder(row) : undefined
}

/**
 * A guest's order: both the order number and the secret token from the confirmation email must
 * match, so order numbers alone can't be used to read someone's order.
 */
export async function getGuestOrder(orderNumber: string, token: string): Promise<Order | undefined> {
  if (!token) return undefined
  const [row] = await findOrders(
    and(eq(schema.orders.orderNumber, orderNumber.toUpperCase()), eq(schema.orders.accessToken, token))
  )
  return row ? toOrder(row) : undefined
}

/** Guest lookup: the email must match the order's, case-insensitively. */
export async function findOrderForLookup(orderNumber: string, email: string) {
  const [row] = await db()
    .select({ orderNumber: schema.orders.orderNumber, accessToken: schema.orders.accessToken })
    .from(schema.orders)
    .where(
      and(
        eq(schema.orders.orderNumber, orderNumber.toUpperCase()),
        sql`lower(${schema.orders.email}) = ${email.trim().toLowerCase()}`
      )
    )
    .limit(1)
  return row
}

/** A shipped sample order the lookup form suggests, so tracking can be tried without buying anything. */
export async function getLookupExample(): Promise<{ email: string; orderNumber: string } | undefined> {
  "use cache"
  cacheLife("days")
  const [row] = await db()
    .select({ email: schema.orders.email, orderNumber: schema.orders.orderNumber })
    .from(schema.orders)
    .where(and(isNull(schema.orders.userId), eq(schema.orders.status, "shipped")))
    .orderBy(desc(schema.orders.createdAt))
    .limit(1)
  return row
}

function toEmail(e: typeof schema.emailLog.$inferSelect, orderNumber?: string | null): EmailLogEntry {
  return {
    id: e.id,
    to: e.toAddress,
    subject: e.subject,
    template: e.template,
    orderNumber: orderNumber ?? undefined,
    status: e.status,
    createdAt: e.createdAt.toISOString(),
    preview: e.preview,
  }
}

/** The emails sent (or logged) for one order, newest first. */
export async function getOrderEmails(orderId: string): Promise<EmailLogEntry[]> {
  const rows = await db()
    .select({ email: schema.emailLog, orderNumber: schema.orders.orderNumber })
    .from(schema.emailLog)
    .leftJoin(schema.orders, eq(schema.orders.id, schema.emailLog.orderId))
    .where(eq(schema.emailLog.orderId, orderId))
    .orderBy(desc(schema.emailLog.createdAt))
  return rows.map((r) => toEmail(r.email, r.orderNumber))
}

/* Admin */

export async function getOrderById(id: string): Promise<Order | undefined> {
  await requireAdmin()
  if (!isUuid(id)) return undefined
  const [row] = await findOrders(eq(schema.orders.id, id))
  return row ? toOrder(row) : undefined
}

export async function getRecentOrders(limit: number): Promise<Order[]> {
  await requireAdmin()
  return (await findOrders(undefined, { limit, offset: 0 })).map(toOrder)
}

export const ADMIN_PAGE_SIZE = 15

export type OrderListFilters = { status?: OrderStatus | "all"; q?: string; page: number }

export async function listOrders(filters: OrderListFilters) {
  await requireAdmin()
  const q = filters.q?.trim()
  const search = q
    ? or(
        ilike(schema.orders.orderNumber, `%${q}%`),
        ilike(schema.orders.customerName, `%${q}%`),
        ilike(schema.orders.email, `%${q}%`)
      )
    : undefined
  const byStatus = filters.status && filters.status !== "all" ? eq(schema.orders.status, filters.status) : undefined
  const where = and(search, byStatus)

  const [[{ total }], statusCounts] = await Promise.all([
    db().select({ total: count() }).from(schema.orders).where(where),
    db()
      .select({ status: schema.orders.status, n: count() })
      .from(schema.orders)
      .groupBy(schema.orders.status),
  ])
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
  const page = Math.min(Math.max(1, filters.page), pageCount)
  const rows = await findOrders(where, { limit: ADMIN_PAGE_SIZE, offset: (page - 1) * ADMIN_PAGE_SIZE })

  const counts = { all: 0 } as Record<OrderStatus | "all", number>
  for (const { status, n } of statusCounts) {
    counts[status] = n
    counts.all += n
  }
  return { items: rows.map(toOrder), total, page, pageCount, counts }
}

/** Badge counts for the admin sidebar: orders waiting to be packed, reviews hidden by moderation. */
export async function getAdminCounts() {
  await requireAdmin()
  const [[{ paid }], [{ hidden }]] = await Promise.all([
    db().select({ paid: count() }).from(schema.orders).where(eq(schema.orders.status, "paid")),
    db().select({ hidden: count() }).from(schema.reviews).where(eq(schema.reviews.status, "hidden")),
  ])
  return { pendingOrders: paid, hiddenReviews: hidden }
}

export type CustomerRow = Customer & { orderCount: number; totalSpentCents: number; lastOrderAt?: string }

/**
 * Guest customers: people who ordered without an account (the sample orders are all guests),
 * grouped by email. Registered accounts are listed separately from Neon Auth (listAccounts).
 */
export async function listCustomers(): Promise<CustomerRow[]> {
  await requireAdmin()
  const paid = inArray(schema.orders.status, PAID_STATUSES)
  const rows = await db()
    .select({
      email: sql<string>`lower(${schema.orders.email})`,
      name: sql<string>`(array_agg(${schema.orders.customerName} order by ${schema.orders.createdAt} desc))[1]`,
      address: sql<{ city?: string; state?: string } | null>`(array_agg(${schema.orders.shippingAddress} order by ${schema.orders.createdAt} desc))[1]`,
      firstOrderAt: sql<string>`min(${schema.orders.createdAt})`,
      lastOrderAt: sql<string | null>`max(${schema.orders.createdAt}) filter (where ${paid})`,
      orderCount: sql<number>`(count(*) filter (where ${paid}))::int`,
      totalSpentCents: sql<number>`coalesce(sum(${schema.orders.totalCents} - ${schema.orders.refundedCents}) filter (where ${paid}), 0)::float8`,
    })
    .from(schema.orders)
    .where(isNull(schema.orders.userId))
    .groupBy(sql`lower(${schema.orders.email})`)

  return rows
    .map((r) => ({
      id: r.email,
      name: r.name,
      email: r.email,
      role: "customer" as const,
      createdAt: new Date(r.firstOrderAt).toISOString(),
      city: r.address?.city ?? "",
      state: r.address?.state ?? "",
      orderCount: r.orderCount,
      totalSpentCents: r.totalSpentCents,
      lastOrderAt: r.lastOrderAt ? new Date(r.lastOrderAt).toISOString() : undefined,
    }))
    .sort((a, b) => b.totalSpentCents - a.totalSpentCents)
}

/** Order history for one customer on the admin order page: by account, or by email for guests. */
export async function getCustomerHistory(order: Pick<Order, "customerId" | "email">) {
  await requireAdmin()
  const who = order.customerId
    ? eq(schema.orders.userId, order.customerId)
    : and(isNull(schema.orders.userId), sql`lower(${schema.orders.email}) = ${order.email.toLowerCase()}`)
  const [row] = await db()
    .select({
      orderCount: sql<number>`(count(*) filter (where ${inArray(schema.orders.status, PAID_STATUSES)}))::int`,
      totalSpentCents: sql<number>`coalesce(sum(${schema.orders.totalCents} - ${schema.orders.refundedCents}) filter (where ${inArray(schema.orders.status, PAID_STATUSES)}), 0)::float8`,
      firstOrderAt: sql<string>`min(${schema.orders.createdAt})`,
    })
    .from(schema.orders)
    .where(who)
  return { ...row, firstOrderAt: new Date(row.firstOrderAt).toISOString() }
}

export async function getEmailLog(limit = 300): Promise<EmailLogEntry[]> {
  await requireAdmin()
  const rows = await db()
    .select({ email: schema.emailLog, orderNumber: schema.orders.orderNumber })
    .from(schema.emailLog)
    .leftJoin(schema.orders, eq(schema.orders.id, schema.emailLog.orderId))
    .orderBy(desc(schema.emailLog.createdAt))
    .limit(limit)
  return rows.map((r) => toEmail(r.email, r.orderNumber))
}
