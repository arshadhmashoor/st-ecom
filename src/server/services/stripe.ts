import "server-only"

import Stripe from "stripe"

let client: Stripe | null | undefined

/**
 * The Stripe client, or null when there's no usable key: checkout then falls back to a simulated
 * test payment. Only test-mode keys are accepted (a secret key, sk_test_, or a restricted key,
 * rk_test_), so a live key can never charge a real card here.
 */
export function stripe(): Stripe | null {
  if (client === undefined) {
    const key = process.env.STRIPE_SECRET_KEY?.trim() ?? ""
    // "sk_test_xxx" in .env.example is a placeholder, not a key.
    client = /^[sr]k_test_[A-Za-z0-9]{20,}$/.test(key) ? new Stripe(key, { appInfo: { name: "Ceylon Royal Mobile" } }) : null
  }
  return client
}

/** The signing secret for webhook events, or null when it isn't set (or is still the placeholder). */
export function stripeWebhookSecret(): string | null {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? ""
  return /^whsec_[A-Za-z0-9]{20,}$/.test(secret) ? secret : null
}

/** "Visa ending 4242", from a payment's latest charge, when Stripe reports the card. */
export function cardLabel(charge: Stripe.Charge | string | null | undefined): string | null {
  if (!charge || typeof charge === "string") return null
  const card = charge.payment_method_details?.card
  if (!card?.last4) return null
  const brand = card.brand ? card.brand.charAt(0).toUpperCase() + card.brand.slice(1) : "Card"
  return `${brand === "Amex" ? "American Express" : brand} ending ${card.last4}`
}
