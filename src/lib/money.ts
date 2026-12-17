import { siteConfig } from "@/config/site"

const formatter = new Intl.NumberFormat(siteConfig.locale, {
  style: "currency",
  currency: siteConfig.currency,
})

/** Formats integer cents as a price, e.g. 12900 → "$129.00". */
export function formatPrice(cents: number): string {
  return formatter.format(cents / 100)
}

const wholeFormatter = new Intl.NumberFormat(siteConfig.locale, {
  style: "currency",
  currency: siteConfig.currency,
  maximumFractionDigits: 0,
})

/** Whole dollars for dashboards, e.g. 4823150 → "$48,232". */
export function formatWholePrice(cents: number): string {
  return wholeFormatter.format(cents / 100)
}

/** Axis ticks: in full under $10,000, compact from there ("$12K"). */
export function formatAxisPrice(dollars: number): string {
  if (Math.abs(dollars) >= 10_000) return `$${Math.round(dollars / 1000)}K`
  return wholeFormatter.format(dollars)
}
