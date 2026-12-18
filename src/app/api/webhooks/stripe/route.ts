import { revalidateTag } from "next/cache"

import { CATALOG_TAG } from "@/server/queries/catalog"
import { syncCheckoutSession } from "@/server/services/orders"
import { stripe, stripeWebhookSecret } from "@/server/services/stripe"

/**
 * Stripe's notifications about Checkout Sessions: a completed payment marks the order paid (even if
 * the shopper closed the tab before returning), and an expired session cancels it and restocks.
 * Every event is verified with the endpoint's signing secret; settling is idempotent, so Stripe's
 * retries and the shopper's return link can both arrive safely.
 */
export async function POST(request: Request) {
  const client = stripe()
  const secret = stripeWebhookSecret()
  if (!client || !secret) return new Response("Stripe webhooks aren't set up on this server.", { status: 503 })

  const signature = request.headers.get("stripe-signature")
  if (!signature) return new Response("Missing Stripe signature.", { status: 400 })
  const body = await request.text()

  let event
  try {
    event = client.webhooks.constructEvent(body, signature, secret)
  } catch {
    return new Response("Invalid Stripe signature.", { status: 400 })
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.expired": {
      const outcome = await syncCheckoutSession(event.data.object)
      if (outcome.released) revalidateTag(CATALOG_TAG, "max")
      break
    }
  }
  return Response.json({ received: true })
}
