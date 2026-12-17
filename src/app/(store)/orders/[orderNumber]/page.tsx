import { LinkIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { OrderDetail, OrderStatusBadge } from "@/components/orders/order-parts"
import { Breadcrumbs } from "@/components/store/page-header"
import { Button } from "@/components/ui/button"
import { formatDate } from "@/lib/format"
import { getGuestOrder } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Your order", robots: { index: false } }

export default function GuestOrderPage({ params, searchParams }: PageProps<"/orders/[orderNumber]">) {
  return (
    <div className="container-page pt-8 pb-24 sm:pt-10">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Track an order", href: "/orders/lookup" }, { label: "Order" }]} />
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-3xl bg-secondary" />}>
        <GuestOrder params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function GuestOrder({ params, searchParams }: Pick<PageProps<"/orders/[orderNumber]">, "params" | "searchParams">) {
  const [{ orderNumber }, { token }] = await Promise.all([params, searchParams])
  // Guests reach this page from the signed link in their email; without a matching token, show nothing.
  const order = await getGuestOrder(orderNumber, typeof token === "string" ? token : "")
  if (!order) {
    return (
      <div className="mx-auto mt-14 max-w-md space-y-4 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-secondary">
          <LinkIcon className="size-6 text-brand" strokeWidth={1.5} />
        </span>
        <h1 className="text-3xl">This link has expired</h1>
        <p className="text-muted-foreground">
          For your privacy, order links only work from your confirmation email. Look the order up instead.
        </p>
        <Button asChild size="lg" className="h-11 px-6">
          <Link href="/orders/lookup">Track an order</Link>
        </Button>
      </div>
    )
  }

  return (
    <>
      <header className="mt-6 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">Order {order.orderNumber}</p>
          <h1 className="text-4xl">Hi {order.customerName.split(" ")[0]}, here&apos;s your order</h1>
          <p className="text-sm text-muted-foreground">Placed {formatDate(order.createdAt)} · {order.email}</p>
        </div>
        <OrderStatusBadge status={order.status} className="px-3 py-1 text-sm" />
      </header>
      <OrderDetail order={order} />
    </>
  )
}
