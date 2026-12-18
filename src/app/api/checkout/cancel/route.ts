import { revalidateTag } from "next/cache"
import { NextResponse, type NextRequest } from "next/server"

import { CATALOG_TAG } from "@/server/queries/catalog"
import { cancelPendingOrder, findOrderByToken, findOrderLink, syncCheckoutSession } from "@/server/services/orders"
import { stripe } from "@/server/services/stripe"

/**
 * Where Stripe Checkout sends the shopper who clicks back instead of paying. The payment page is
 * closed (expired) so it can't be paid later, the order is cancelled and its stock goes back, and
 * the shopper returns to checkout with their cart as it was. The order's secret token proves it's
 * theirs. If the payment had in fact gone through, they get the receipt instead.
 */
export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url), 303)
  const params = request.nextUrl.searchParams
  const orderNumber = params.get("order")
  const token = params.get("token")
  if (!orderNumber || !token) return to("/checkout")

  try {
    const order = await findOrderByToken(orderNumber, token)
    if (!order) return to("/checkout")
    if (order.status !== "pending") {
      return order.status === "cancelled" ? to("/checkout?payment=cancelled") : to(receipt(order))
    }

    const client = stripe()
    if (client && order.sessionId) {
      let session = await client.checkout.sessions.retrieve(order.sessionId)
      if (session.status === "open") session = await client.checkout.sessions.expire(order.sessionId)
      const outcome = await syncCheckoutSession(session)
      if (outcome.released) revalidateTag(CATALOG_TAG, "max")
      if (outcome.paid) {
        const link = await findOrderLink(order.id)
        return to(link ? receipt(link) : "/checkout")
      }
    } else if (await cancelPendingOrder(order.id, "Payment cancelled by the shopper; items restocked")) {
      revalidateTag(CATALOG_TAG, "max")
    }
    return to("/checkout?payment=cancelled")
  } catch (error) {
    console.error("[checkout] cancelling a payment failed", error)
    return to("/checkout?payment=error")
  }
}

const receipt = (o: { orderNumber: string; accessToken: string }) =>
  `/checkout/success?order=${encodeURIComponent(o.orderNumber)}&token=${encodeURIComponent(o.accessToken)}`
