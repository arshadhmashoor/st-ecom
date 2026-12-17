import type { Metadata } from "next"

import { CheckoutSuccess } from "@/components/cart/checkout-success"

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } }

// In production this page reads `session_id`, asks Stripe for the session and shows the paid order.
// The demo shows the order saved by the demo checkout instead.
export default function CheckoutSuccessPage() {
  return (
    <div className="container-page pt-10 pb-24 sm:pt-14">
      <CheckoutSuccess />
    </div>
  )
}
