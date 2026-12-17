import "server-only"

import { requireAdmin } from "@/lib/auth/session"
import { categoryTree } from "@/config/categories"
import { customers } from "@/lib/mock/customers"
import { orders } from "@/lib/mock/orders"
import { products } from "@/lib/mock/products"
import { MOCK_NOW, daysAgo } from "@/lib/mock/random"
import { LOW_STOCK_THRESHOLD } from "@/lib/product"
import { PAID_STATUSES } from "@/lib/orders"
import type { Order } from "@/lib/types"

export type DailyPoint = { date: string; revenueCents: number; orders: number }

export type Kpis = {
  revenueCents: number
  orders: number
  aovCents: number
  newCustomers: number
}

export type RangeSummary = {
  days: number
  current: Kpis
  /** The same-length period before; null when the demo data doesn't reach back that far. */
  previous: Kpis | null
  topProducts: { id: string; name: string; image: string; units: number; revenueCents: number }[]
  departments: { slug: string; name: string; revenueCents: number }[]
}

const DAY = 86_400_000
const DATA_DAYS = 90
const paid = (o: Order) => PAID_STATUSES.includes(o.status)
const net = (o: Order) => o.totalCents - o.refundedCents

function inWindow(iso: string, fromDaysAgo: number, toDaysAgo: number) {
  const t = Date.parse(iso)
  const end = Date.parse(MOCK_NOW) - toDaysAgo * DAY
  const start = Date.parse(MOCK_NOW) - fromDaysAgo * DAY
  return t > start && t <= end
}

function kpis(fromDaysAgo: number, toDaysAgo: number): Kpis {
  const list = orders.filter((o) => paid(o) && inWindow(o.createdAt, fromDaysAgo, toDaysAgo))
  const revenueCents = list.reduce((s, o) => s + net(o), 0)
  return {
    revenueCents,
    orders: list.length,
    aovCents: list.length ? Math.round(revenueCents / list.length) : 0,
    newCustomers: customers.filter((c) => inWindow(c.createdAt, fromDaysAgo, toDaysAgo)).length,
  }
}

function summary(days: number): RangeSummary {
  const list = orders.filter((o) => paid(o) && inWindow(o.createdAt, days, 0))
  const byProduct = new Map<string, { units: number; revenueCents: number }>()
  const byDepartment = new Map<string, number>()
  for (const o of list) {
    for (const i of o.items) {
      const row = byProduct.get(i.productId) ?? { units: 0, revenueCents: 0 }
      row.units += i.quantity
      row.revenueCents += i.unitPriceCents * i.quantity
      byProduct.set(i.productId, row)
      const dept = products.find((p) => p.id === i.productId)?.department
      if (dept) byDepartment.set(dept, (byDepartment.get(dept) ?? 0) + i.unitPriceCents * i.quantity)
    }
  }
  return {
    days,
    current: kpis(days, 0),
    previous: days * 2 <= DATA_DAYS ? kpis(days * 2, days) : null,
    topProducts: [...byProduct]
      .map(([id, v]) => {
        const p = products.find((x) => x.id === id)!
        return { id, name: p.name, image: p.media[0].url, ...v }
      })
      .sort((a, b) => b.revenueCents - a.revenueCents)
      .slice(0, 5),
    departments: categoryTree
      .map((d) => ({ slug: d.slug, name: d.navLabel, revenueCents: byDepartment.get(d.slug) ?? 0 }))
      .sort((a, b) => b.revenueCents - a.revenueCents),
  }
}

export async function getDashboard() {
  await requireAdmin()
  const daily: DailyPoint[] = Array.from({ length: DATA_DAYS }, (_, i) => {
    const age = DATA_DAYS - 1 - i
    const date = daysAgo(age).slice(0, 10)
    const list = orders.filter((o) => paid(o) && o.createdAt.startsWith(date))
    return { date, revenueCents: list.reduce((s, o) => s + net(o), 0), orders: list.length }
  })

  const atRisk = products
    .filter((p) => p.status === "active")
    .flatMap((p) => p.variants.map((v) => ({ product: p, variant: v })))
    .filter(({ variant }) => variant.stock <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.variant.stock - b.variant.stock)
  const soldOut = atRisk.filter(({ variant }) => variant.stock === 0)
  const runningLow = atRisk.filter(({ variant }) => variant.stock > 0)
  // Up to three of each, so a long sold-out list doesn't hide what's about to run out.
  const lowStockSummary = { soldOut: soldOut.length, runningLow: runningLow.length }
  const lowStock = [...soldOut.slice(0, 3), ...runningLow.slice(0, 6 - Math.min(3, soldOut.length))]
    .map(({ product, variant }) => ({
      productId: product.id,
      name: product.name,
      variant: variant.name,
      sku: variant.sku,
      stock: variant.stock,
      image: product.media[0].url,
    }))

  return {
    daily,
    ranges: [summary(7), summary(30), summary(90)],
    lowStock,
    lowStockSummary,
    recentOrders: orders.slice(0, 6),
  }
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>
