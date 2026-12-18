/**
 * About 90 days of generated demo orders, so the account pages, admin tables and analytics have
 * realistic data. Deterministic: the same seed always produces the same orders.
 */
import { siteConfig } from "@/config/site"
import type { Carrier } from "@/lib/carriers"
import { variantPrice } from "@/lib/product"
import type { Customer, Order, OrderEvent, OrderItem, OrderStatus, Product } from "@/lib/types"

import { addressFor, customers, demoUser } from "./customers"
import { products } from "./products"
import { addHours, createRandom, daysAgo } from "./random"

const rand = createRandom(42)
const active = products.filter((p) => p.status === "active")
// Featured products sell more often.
const weighted = active.flatMap((p) => (p.featured ? [p, p, p] : [p]))

/** Sri Lankan couriers (lib/carriers) with the shape of their tracking numbers. */
const carriers: { name: Carrier; number: () => string }[] = [
  { name: "Domex", number: () => `DX${rand.int(100000000, 999999999)}` },
  { name: "Pronto", number: () => `PR${rand.int(100000000, 999999999)}` },
  { name: "Sri Lanka Post", number: () => `RR${rand.int(100000000, 999999999)}LK` },
]

const TAX_RATE = 0.07
const [standardRate, expressRate] = siteConfig.shipping.options

function item(product: Product, variantIndex: number, quantity: number): OrderItem {
  const v = product.variants[variantIndex % product.variants.length]
  return {
    productId: product.id,
    productSlug: product.slug,
    variantId: v.id,
    productName: product.name,
    variantName: v.name,
    sku: v.sku,
    imageUrl: product.media[0].url,
    unitPriceCents: variantPrice(product, v),
    quantity,
  }
}

function buildEvents(o: Omit<Order, "events">): OrderEvent[] {
  const events: OrderEvent[] = [{ status: "pending", note: "Checkout started", createdAt: o.createdAt }]
  if (o.status === "pending") return events
  if (o.status === "cancelled") {
    events.push({ status: "cancelled", note: "Checkout session expired; stock released", createdAt: addHours(o.createdAt, 0.5) })
    return events
  }
  events.push({ status: "paid", note: "Payment received via Stripe", createdAt: o.paidAt! })
  const order: OrderStatus[] = ["paid", "processing", "shipped", "delivered"]
  const reached = (s: OrderStatus) =>
    ["refunded", "partially_refunded"].includes(o.status) ? true : order.indexOf(o.status) >= order.indexOf(s)
  if (reached("processing")) {
    events.push({ status: "processing", note: "Packing your order", createdAt: addHours(o.paidAt!, 16) })
  }
  if (reached("shipped") && o.shippedAt) {
    events.push({ status: "shipped", note: `Shipped with ${o.carrier} · ${o.trackingNumber}`, createdAt: o.shippedAt })
  }
  if (reached("delivered") && o.deliveredAt) {
    events.push({ status: "delivered", note: "Delivered to the front door", createdAt: o.deliveredAt })
  }
  if (o.status === "refunded") {
    events.push({ status: "refunded", note: "Full refund issued; items restocked", createdAt: addHours(o.deliveredAt ?? o.paidAt!, 72) })
  }
  if (o.status === "partially_refunded") {
    events.push({
      status: "partially_refunded",
      note: "Partial refund for one item returned",
      createdAt: addHours(o.deliveredAt ?? o.paidAt!, 96),
    })
  }
  return events
}

function statusForAge(age: number): OrderStatus {
  const r = rand.next()
  if (age === 0) return r < 0.12 ? "pending" : r < 0.6 ? "paid" : "processing"
  if (age <= 2) return r < 0.04 ? "cancelled" : r < 0.35 ? "paid" : "processing"
  if (age <= 5) return r < 0.03 ? "cancelled" : r < 0.3 ? "processing" : "shipped"
  if (age <= 8) return r < 0.03 ? "cancelled" : r < 0.4 ? "shipped" : "delivered"
  if (r < 0.03) return "cancelled"
  if (r < 0.05) return "refunded"
  if (r < 0.07) return "partially_refunded"
  return "delivered"
}

let sequence = 100100

function makeOrder(customer: Customer, items: OrderItem[], age: number, status: OrderStatus): Order {
  const createdAt = daysAgo(age, rand.int(7, 22), rand.int(0, 59))
  const subtotalCents = items.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0)
  const express = rand.chance(0.18)
  const free = subtotalCents >= siteConfig.shipping.freeThresholdCents
  const shippingCents = express ? expressRate.amountCents : free ? 0 : standardRate.amountCents
  // Whole rupees, like every price in the store.
  const taxCents = Math.round((subtotalCents * TAX_RATE) / 100) * 100
  const totalCents = subtotalCents + shippingCents + taxCents
  const paid = status !== "pending" && status !== "cancelled"
  const shippedStatuses: OrderStatus[] = ["shipped", "delivered", "refunded", "partially_refunded"]
  const shipped = shippedStatuses.includes(status)
  const delivered = status === "delivered" || (shipped && status !== "shipped")
  const carrier = rand.pick(carriers)
  const trackingNumber = shipped ? carrier.number() : undefined
  const paidAt = paid ? addHours(createdAt, 0.05) : undefined
  const shippedAt = shipped && paidAt ? addHours(paidAt, express ? 20 : 34) : undefined
  const deliveredAt = delivered && shippedAt ? addHours(shippedAt, express ? 30 : 70) : undefined
  const refundedCents =
    status === "refunded"
      ? totalCents
      : status === "partially_refunded"
        ? items[items.length - 1].unitPriceCents
        : 0

  sequence += rand.int(1, 3)
  const base: Omit<Order, "events"> = {
    id: `o-${sequence}`,
    orderNumber: `CR-${sequence}`,
    customerId: customer.id,
    email: customer.email,
    customerName: customer.name,
    status,
    items,
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents,
    refundedCents,
    shippingMethod: express ? "express" : "standard",
    shippingAddress: addressFor(customer),
    carrier: shipped ? carrier.name : undefined,
    trackingNumber,
    accessToken: `tok_${sequence.toString(36)}${rand.int(100000, 999999).toString(36)}`,
    createdAt,
    paidAt,
    shippedAt,
    deliveredAt,
  }
  return { ...base, events: buildEvents(base) }
}

const byId = (id: string) => products.find((p) => p.id === id)!

/** Hand-picked orders for the demo account, so its order history tells a story. */
const demoOrders: Record<number, { items: OrderItem[]; status: OrderStatus }> = {
  70: { items: [item(byId("p3"), 0, 1), item(byId("p12"), 0, 1)], status: "partially_refunded" },
  40: { items: [item(byId("p28"), 0, 1)], status: "delivered" },
  15: { items: [item(byId("p1"), 0, 1), item(byId("p5"), 0, 1)], status: "delivered" },
  4: { items: [item(byId("p9"), 1, 1), item(byId("p17"), 1, 1)], status: "shipped" },
  1: { items: [item(byId("p2"), 0, 1), item(byId("p18"), 0, 2)], status: "processing" },
}

function generate(): Order[] {
  const out: Order[] = []
  for (let age = 89; age >= 0; age--) {
    const dayIso = daysAgo(age)
    const weekday = new Date(dayIso).getUTCDay()
    const weekend = weekday === 0 || weekday === 6
    const trend = (89 - age) / 89 // business grows over the quarter
    const blackFriday = age >= 17 && age <= 21 ? 6 : 0
    const count = 2 + Math.round(trend * 3) + (weekend ? 2 : 0) + blackFriday + rand.int(0, 2)

    const demo = demoOrders[age]
    if (demo) out.push(makeOrder(demoUser, demo.items, age, demo.status))

    const eligible = customers.filter((c) => c.id !== demoUser.id && Date.parse(c.createdAt) <= Date.parse(dayIso) + 86_400_000)
    for (let n = 0; n < count && eligible.length > 0; n++) {
      const customer = rand.pick(eligible)
      const lines = rand.chance(0.6) ? 1 : rand.chance(0.7) ? 2 : 3
      const items: OrderItem[] = []
      for (let l = 0; l < lines; l++) {
        const p = rand.pick(weighted)
        if (items.some((i) => i.productId === p.id)) continue
        items.push(item(p, rand.int(0, p.variants.length - 1), rand.chance(0.85) ? 1 : 2))
      }
      out.push(makeOrder(customer, items, age, statusForAge(age)))
    }
  }
  return out.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

/** All orders, newest first. */
export const orders: Order[] = generate()
