import { PackageSearchIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { OrderLookupForm } from "@/components/orders/order-lookup-form"
import { Breadcrumbs } from "@/components/store/page-header"
import { demoUser } from "@/lib/mock/customers"
import { getCustomerOrders } from "@/server/queries/orders"

export const metadata: Metadata = {
  title: "Track an order",
  description: "Look up an order with your email and order number.",
}

export default async function OrderLookupPage() {
  // A sample order the form can prefill, so the lookup can be tried without placing one.
  const [latest] = await getCustomerOrders(demoUser.id)

  return (
    <div className="container-page pt-8 pb-24 sm:pt-10">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Track an order" }]} />
      <div className="mx-auto mt-10 max-w-md">
        <div className="mb-8 space-y-3 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-secondary">
            <PackageSearchIcon className="size-6 text-brand" strokeWidth={1.5} />
          </span>
          <h1 className="text-4xl">Track an order</h1>
          <p className="text-muted-foreground">
            Checked out as a guest? Enter your details to see your order&apos;s status and tracking.
          </p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          <OrderLookupForm example={{ email: latest.email, orderNumber: latest.orderNumber }} />
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Have an account?{" "}
          <Link href="/account/orders" className="font-medium text-foreground underline-offset-4 hover:underline">
            See all your orders
          </Link>
        </p>
      </div>
    </div>
  )
}
