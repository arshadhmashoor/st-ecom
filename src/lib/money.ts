import { siteConfig } from "@/config/site"

const formatter = new Intl.NumberFormat(siteConfig.locale, {
  style: "currency",
  currency: siteConfig.currency,
})

/** Formats integer cents as a price, e.g. 12900 → "$129.00". */
export function formatPrice(cents: number): string {
  return formatter.format(cents / 100)
}
