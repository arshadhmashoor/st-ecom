import { revalidateTag } from "next/cache"
import { NextResponse, type NextRequest } from "next/server"

import { CATALOG_TAG } from "@/server/queries/catalog"
import { findOrderLink, syncCheckoutSession } from "@/server/services/orders"
import { stripe } from "@/server/services/stripe"

/**
 * Where Stripe Checkout sends the shopper after paying. It asks Stripe for the session's state and
 * settles the order, so the receipt is right even before (or without) the webhook, then opens the
 * receipt with the order's secret link. Settling is idempotent, so a reload changes nothing.
 */
export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url), 303)
  const sessionId = request.nextUrl.searchParams.get("session_id")
  const client = stripe()
  if (!client || !sessionId?.startsWith("cs_")) return to("/checkout")

  try {
    const session = await client.checkout.sessions.retrieve(sessionId)
    const outcome = await syncCheckoutSession(session)
    if (outcome.released) revalidateTag(CATALOG_TAG, "max")
    const order = outcome.orderId ? await findOrderLink(outcome.orderId) : undefined
    if (!order) return to("/checkout")
    if (!outcome.paid) return to("/checkout?payment=incomplete")
    return to(`/checkout/success?order=${encodeURIComponent(order.orderNumber)}&token=${encodeURIComponent(order.accessToken)}`)
  } catch (error) {
    console.error("[checkout] return from Stripe failed", error)
    return to("/checkout?payment=error")
  }
}
