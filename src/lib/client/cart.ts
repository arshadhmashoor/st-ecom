"use client"

import { siteConfig } from "@/config/site"
import { MAX_PER_LINE, type CartIssue } from "@/lib/checkout"

import { createPersistentStore } from "./persistent-store"

export { MAX_PER_LINE }

export type CartLine = {
  variantId: string
  productId: string
  slug: string
  name: string
  variantName: string
  sku: string
  image: string
  unitPriceCents: number
  quantity: number
  /** Units in stock when added; the stepper won't go past it. */
  maxQuantity: number
}

const cart = createPersistentStore<CartLine[]>("crm-cart-v1", [])
const sheet = createPersistentStore<boolean>("crm-cart-open", false, { persist: false })

export function addToCart(line: Omit<CartLine, "quantity">, quantity = 1) {
  cart.set((lines) => {
    const cap = Math.min(line.maxQuantity, MAX_PER_LINE)
    const existing = lines.find((l) => l.variantId === line.variantId)
    if (existing) {
      return lines.map((l) =>
        l.variantId === line.variantId ? { ...l, quantity: Math.min(cap, l.quantity + quantity) } : l
      )
    }
    return [...lines, { ...line, quantity: Math.min(cap, quantity) }]
  })
}

export function setLineQuantity(variantId: string, quantity: number) {
  cart.set((lines) =>
    quantity <= 0
      ? lines.filter((l) => l.variantId !== variantId)
      : lines.map((l) =>
          l.variantId === variantId ? { ...l, quantity: Math.min(quantity, l.maxQuantity, MAX_PER_LINE) } : l
        )
  )
}

export function removeLine(variantId: string) {
  cart.set((lines) => lines.filter((l) => l.variantId !== variantId))
}

export function clearCart() {
  cart.set([])
}

export function getCartLines() {
  return cart.get()
}

export function useCart() {
  const lines = cart.useStore()
  const subtotalCents = lines.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0)
  const count = lines.reduce((s, l) => s + l.quantity, 0)
  const freeShippingRemainingCents = Math.max(0, siteConfig.shipping.freeThresholdCents - subtotalCents)
  return { lines, subtotalCents, count, freeShippingRemainingCents }
}

export function useCartSheet() {
  return { open: sheet.useStore(), setOpen: (open: boolean) => sheet.set(open) }
}

export function openCartSheet() {
  sheet.set(true)
}

/** Brings the cart in line with what checkout found: sold-out lines go, quantities and prices update. */
export function applyCartIssues(issues: CartIssue[]) {
  const byVariant = new Map(issues.map((i) => [i.variantId, i]))
  cart.set((lines) =>
    lines.flatMap((l) => {
      const issue = byVariant.get(l.variantId)
      if (!issue) return [l]
      if (issue.kind === "unavailable" || (issue.kind === "stock" && !issue.available)) return []
      if (issue.kind === "stock") {
        const available = issue.available!
        return [{ ...l, quantity: Math.min(l.quantity, available), maxQuantity: available }]
      }
      return [{ ...l, unitPriceCents: issue.unitPriceCents ?? l.unitPriceCents }]
    })
  )
}
