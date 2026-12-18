import type { Metadata } from "next"
import { Suspense } from "react"

import { CheckoutForm, CheckoutSkeleton } from "@/components/checkout/checkout-form"
import { PageHeader } from "@/components/store/page-header"
import { getCurrentUser } from "@/lib/auth/session"
import { getCustomerProfile } from "@/server/queries/customer"
import { getTaxSettings } from "@/server/queries/settings"
import { stripe } from "@/server/services/stripe"

export const metadata: Metadata = { title: "Checkout", robots: { index: false } }

export default function CheckoutPage() {
  return (
    <>
      <PageHeader
        crumbs={[{ label: "Home", href: "/" }, { label: "Cart", href: "/cart" }, { label: "Checkout" }]}
        title="Checkout"
      />
      <div className="container-page pb-24">
        <Suspense fallback={<CheckoutSkeleton />}>
          <Checkout />
        </Suspense>
      </div>
    </>
  )
}

/** Signed-in shoppers check out with their account email and saved address; guests type theirs. */
async function Checkout() {
  const [user, tax] = await Promise.all([getCurrentUser(), getTaxSettings()])
  const profile = user ? await getCustomerProfile(user.id) : undefined
  return (
    <CheckoutForm
      user={user ? { name: user.name, email: user.email } : null}
      savedAddress={profile?.address}
      tax={tax}
      payments={stripe() ? "stripe" : "simulated"}
    />
  )
}
