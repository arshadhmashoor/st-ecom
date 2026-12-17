"use client"

import type { CartLine } from "./cart"
import { createPersistentStore } from "./persistent-store"

/** The order created by the demo checkout, shown on the success page. */
export type DemoOrder = {
  orderNumber: string
  /** Empty for guests: Stripe Checkout collects their email. */
  email: string
  createdAt: string
  lines: CartLine[]
  subtotalCents: number
  shippingCents: number
  taxCents: number
  totalCents: number
  shippingMethod: "standard" | "express"
}

const lastOrder = createPersistentStore<DemoOrder | null>("crm-last-order", null)

export const saveLastOrder = (order: DemoOrder) => lastOrder.set(order)
export const useLastOrder = () => lastOrder.useStore()
