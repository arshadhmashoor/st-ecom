import "server-only"

import { requireAdmin } from "@/lib/auth/session"
import { customers, demoUser } from "@/lib/mock/customers"
import { emailLog } from "@/lib/mock/emails"
import { orders } from "@/lib/mock/orders"
import { PAID_STATUSES } from "@/lib/orders"
import type { Customer, EmailLogEntry, Order, OrderStatus } from "@/lib/types"

export async function getCustomerOrders(customerId: string): Promise<Order[]> {
  return orders.filter((o) => o.customerId === customerId)
}

/**
 * Order history for a signed-in account. Checkout isn't connected yet, so every account sees the
 * sample history; the order pages say so. Swap in a query by user id once orders are stored.
 */
export async function getAccountOrders(userId: string): Promise<Order[]> {
  void userId
  return getCustomerOrders(demoUser.id)
}

/** One order from the account's history, or undefined when it isn't theirs. */
export async function getAccountOrder(userId: string, orderNumber: string): Promise<Order | undefined> {
  const mine = await getAccountOrders(userId)
  return mine.find((o) => o.orderNumber === orderNumber.toUpperCase())
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
  return orders.find((o) => o.orderNumber === orderNumber.toUpperCase())
}

export async function getOrderById(id: string): Promise<Order | undefined> {
  await requireAdmin()
  return orders.find((o) => o.id === id)
}

export async function getOrderEmails(orderNumber: string): Promise<EmailLogEntry[]> {
  return emailLog.filter((e) => e.orderNumber === orderNumber)
}

/** Order numbers to prerender: the demo account's orders plus the most recent ones. */
export async function getFeaturedOrderNumbers(): Promise<string[]> {
  return orders
    .filter((o, i) => o.customerId === demoUser.id || i < 20)
    .map((o) => o.orderNumber)
}

export async function getOrderIds(limit = 40): Promise<string[]> {
  return orders.slice(0, limit).map((o) => o.id)
}

export const ADMIN_PAGE_SIZE = 15

export type OrderListFilters = { status?: OrderStatus | "all"; q?: string; page: number }

export async function listOrders(filters: OrderListFilters) {
  await requireAdmin()
  const q = filters.q?.trim().toLowerCase()
  const matching = orders.filter((o) => {
    if (filters.status && filters.status !== "all" && o.status !== filters.status) return false
    if (q && !`${o.orderNumber} ${o.customerName} ${o.email}`.toLowerCase().includes(q)) return false
    return true
  })
  const pageCount = Math.max(1, Math.ceil(matching.length / ADMIN_PAGE_SIZE))
  const page = Math.min(Math.max(1, filters.page), pageCount)
  const counts = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.status] = (acc[o.status] ?? 0) + 1
    return acc
  }, {})
  return {
    items: matching.slice((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE),
    total: matching.length,
    page,
    pageCount,
    counts: { all: orders.length, ...counts } as Record<OrderStatus | "all", number>,
  }
}

export type CustomerRow = Customer & { orderCount: number; totalSpentCents: number; lastOrderAt?: string }

export async function listCustomers(): Promise<CustomerRow[]> {
  await requireAdmin()
  return customers
    .map((c) => {
      const mine = orders.filter((o) => o.customerId === c.id && PAID_STATUSES.includes(o.status))
      return {
        ...c,
        orderCount: mine.length,
        totalSpentCents: mine.reduce((s, o) => s + o.totalCents - o.refundedCents, 0),
        lastOrderAt: mine[0]?.createdAt,
      }
    })
    .sort((a, b) => b.totalSpentCents - a.totalSpentCents)
}

export async function getEmailLog(): Promise<EmailLogEntry[]> {
  await requireAdmin()
  return emailLog
}
