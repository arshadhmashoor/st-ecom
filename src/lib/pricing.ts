import { siteConfig } from "@/config/site"

/**
 * Order math shared by the cart (what the shopper sees) and checkout (what is charged), so the two
 * always agree. Everything is in integer cents.
 *
 * Tax is off by default: the shopper pays the product prices plus shipping. An admin can turn tax
 * on with a percentage (Admin → Settings); it is then charged on the order total, items plus
 * shipping.
 */

export type ShippingMethod = (typeof siteConfig.shipping.options)[number]["id"]

/** The store's tax switch and rate. The rate is in basis points: 750 is 7.5%. */
export type TaxSettings = { enabled: boolean; rateBps: number }

export const NO_TAX: TaxSettings = { enabled: false, rateBps: 0 }

/** Highest rate an admin can set, in basis points (30%). */
export const MAX_TAX_BPS = 3000

/** Shipping for a cart subtotal: standard is free over the threshold, express is always charged. */
export function shippingFor(subtotalCents: number, method: ShippingMethod) {
  const option = siteConfig.shipping.options.find((o) => o.id === method)!
  if (method === "standard" && subtotalCents >= siteConfig.shipping.freeThresholdCents) return 0
  return option.amountCents
}

export const isTaxCharged = (tax: TaxSettings) => tax.enabled && tax.rateBps > 0

/** Tax on an amount, rounded to the nearest whole rupee like every other price; 0 while tax is off. */
export function taxFor(amountCents: number, tax: TaxSettings) {
  return isTaxCharged(tax) ? Math.round((amountCents * tax.rateBps) / 1_000_000) * 100 : 0
}

export function orderTotals(subtotalCents: number, method: ShippingMethod, tax: TaxSettings = NO_TAX) {
  const shippingCents = shippingFor(subtotalCents, method)
  const taxCents = taxFor(subtotalCents + shippingCents, tax)
  return { subtotalCents, shippingCents, taxCents, totalCents: subtotalCents + shippingCents + taxCents }
}

/** 750 → "7.5%". */
export const formatTaxRate = (rateBps: number) =>
  `${(rateBps / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`
