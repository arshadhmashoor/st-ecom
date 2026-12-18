/**
 * Money is stored as integer cents (1/100 of a rupee) and shown the way Sri Lankan shops write it:
 * "Rs. 14,990", with decimals only when there are cents ("Rs. 1,234.50"). The string is built by
 * hand rather than with Intl's LKR currency format, whose symbol differs between Node and browsers
 * and would make server and client render different text.
 */
const SYMBOL = "Rs."
// A no-break space keeps "Rs." on the same line as the amount.
const prefix = `${SYMBOL} `

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 })
const withCents = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Formats integer cents as a price, e.g. 1499000 → "Rs. 14,990"; 123450 → "Rs. 1,234.50". */
export function formatPrice(cents: number): string {
  const sign = cents < 0 ? "−" : ""
  const abs = Math.abs(cents)
  return `${sign}${prefix}${(abs % 100 === 0 ? whole : withCents).format(abs / 100)}`
}

/** Whole rupees for dashboards, e.g. 4823150 → "Rs. 48,232". */
export function formatWholePrice(cents: number): string {
  const sign = cents < 0 ? "−" : ""
  return `${sign}${prefix}${whole.format(Math.abs(cents) / 100)}`
}

/** Axis ticks in rupees: in full under Rs. 10,000, then "Rs. 250K" and "Rs. 1.2M". */
export function formatAxisPrice(rupees: number): string {
  const abs = Math.abs(rupees)
  const sign = rupees < 0 ? "−" : ""
  if (abs >= 1_000_000) return `${sign}${prefix}${Number((abs / 1_000_000).toFixed(1))}M`
  if (abs >= 10_000) return `${sign}${prefix}${Math.round(abs / 1000)}K`
  return `${sign}${prefix}${whole.format(abs)}`
}

/** Converts a typed amount ("14990" or "14,990.50") to cents; NaN when it isn't a number. */
export function parseAmount(text: string): number {
  const cleaned = text.trim().replace(/,/g, "")
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return Number.NaN
  return Math.round(Number(cleaned) * 100)
}

/** Cents as a plain amount for an input field: 1499000 → "14990", 123450 → "1234.50". */
export function toAmountInput(cents?: number | null): string {
  if (cents === undefined || cents === null) return ""
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)
}
