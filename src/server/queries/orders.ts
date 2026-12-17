import "server-only"

import { customers, demoUser } from "@/lib/mock/customers"
import { emailLog } from "@/lib/mock/emails"
import { orders } from "@/lib/mock/orders"
import { PAID_STATUSES } from "@/lib/orders"
import type { Customer, EmailLogEntry, Order, OrderStatus } from "@/lib/types"

/** The signed-in user. Neon Auth replaces this in Milestone 3; for now the demo account is always signed in. */
export async function getCurrentUser(): Promise<Customer> {
  return demoUser
}

export async function getCustomerOrders(customerId: string): Promise<Order[]> {
  return orders.filter((o) => o.customerId === customerId)
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
  return orders.find((o) => o.orderNumber === orderNumber.toUpperCase())
}

export async function getOrderById(id: string): Promise<Order | undefined> {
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
  return emailLog
}
