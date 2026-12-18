import { siteConfig } from "@/config/site"
import { formatPrice } from "@/lib/money"

/** Delivery wording built from the shipping settings, so the copy never drifts from what's charged. */

const [standard, express] = siteConfig.shipping.options

/** "Rs. 25,000" */
export const freeShippingFrom = formatPrice(siteConfig.shipping.freeThresholdCents)

/** "Standard delivery is Rs. 450 (2–5 business days), free on orders of Rs. 25,000 or more. Express …" */
export const shippingSummary =
  `Standard delivery is ${formatPrice(standard.amountCents)} and arrives in ${standard.minDays}–${standard.maxDays} business days; ` +
  `it's free on orders of ${freeShippingFrom} or more. Express is ${formatPrice(express.amountCents)} and arrives in ` +
  `${express.minDays}–${express.maxDays} business days.`
