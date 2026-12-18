import { CheckIcon, ClockIcon, MailIcon, ReceiptTextIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { ClearCart } from "@/components/checkout/clear-cart"
import { AddressBlock, OrderItems, OrderTotals } from "@/components/orders/order-parts"
import { Button } from "@/components/ui/button"
import { getCurrentUser } from "@/lib/auth/session"
import { formatDate } from "@/lib/format"
import { getAccountOrder, getGuestOrder } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } }

export default function CheckoutSuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <div className="container-page pt-10 pb-24 sm:pt-14">
      <Suspense fallback={<div className="mx-auto h-[36rem] max-w-2xl animate-pulse rounded-3xl bg-secondary" />}>
        <Receipt searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

/** The order just placed, read back from the database with its secret link token. */
async function Receipt({ searchParams }: Pick<PageProps<"/checkout/success">, "searchParams">) {
  const { order: orderNumber, token } = await searchParams
  const [order, user] = await Promise.all([
    typeof orderNumber === "string" && typeof token === "string" ? getGuestOrder(orderNumber, token) : undefined,
    getCurrentUser(),
  ])

  if (!order) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-16 text-center">
        <h1 className="text-4xl">No recent order</h1>
        <p className="text-muted-foreground">
          This page shows your receipt right after checkout. Looking for an earlier order? Track it with your email and
          order number.
        </p>
        <div className="flex justify-center gap-2">
          <Button asChild size="lg" className="h-11 px-6">
            <Link href="/orders/lookup">Track an order</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-11 px-6">
            <Link href="/shop">Browse the store</Link>
          </Button>
        </div>
      </div>
    )
  }

  // Orders placed while signed in live in the account; guests keep the secret link.
  const mine = !!user && !!(await getAccountOrder(user.id, order.orderNumber))
  const orderLink = mine
    ? `/account/orders/${order.orderNumber}`
    : `/orders/${order.orderNumber}?token=${encodeURIComponent(token as string)}`

  // The return link from Stripe only lands here once the payment went through; an old or shared link may not.
  const paid = !!order.paidAt
  return (
    <div className="mx-auto max-w-2xl space-y-8 py-4">
      {paid && <ClearCart />}
      <div className="space-y-4 text-center">
        <span
          className={
            paid
              ? "mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
              : "mx-auto flex size-16 items-center justify-center rounded-full bg-amber-100 text-amber-800"
          }
        >
          {paid ? <CheckIcon className="size-8" strokeWidth={2.5} /> : <ClockIcon className="size-8" />}
        </span>
        <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">
          {paid ? "Order confirmed" : order.status === "cancelled" ? "Order cancelled" : "Awaiting payment"}
        </p>
        <h1 className="text-4xl text-balance sm:text-5xl">Thank you, {order.customerName.split(" ")[0]}</h1>
        <p className="text-muted-foreground">
          Order <strong className="text-foreground">{order.orderNumber}</strong> was placed on {formatDate(order.createdAt)}
          {paid
            ? order.stripePaymentIntentId
              ? " and paid by card through Stripe (test mode)."
              : " and paid with a simulated test payment."
            : order.status === "cancelled"
              ? ". It was cancelled before payment, so nothing was charged."
              : ". We haven't received its payment yet."}
        </p>
        {paid && (
          <p className="mx-auto flex max-w-md items-start justify-center gap-2 rounded-xl bg-secondary/70 px-4 py-3 text-left text-sm">
            <MailIcon className="mt-0.5 size-4 shrink-0 text-brand" />
            <span>
              Your confirmation for {order.email} is saved with the order. In this demo store, emails are delivered only to
              the store owner&apos;s inbox.
            </span>
          </p>
        )}
      </div>

      <section className="space-y-4 rounded-3xl border border-border bg-card p-6">
        <h2 className="font-sans text-sm font-semibold tracking-[0.18em] uppercase">What you ordered</h2>
        <OrderItems order={order} />
        <div className="border-t border-border pt-4">
          <OrderTotals order={order} />
        </div>
        {order.shippingAddress && (
          <div className="space-y-1.5 border-t border-border pt-4">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">Shipping to</h3>
            <AddressBlock address={order.shippingAddress} />
          </div>
        )}
      </section>

      {!mine && (
        <p className="flex items-start gap-2 rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground">
          <ReceiptTextIcon className="mt-0.5 size-4 shrink-0 text-brand" />
          <span>
            Bookmark your{" "}
            <Link href={orderLink} className="font-medium text-foreground underline-offset-4 hover:underline">
              order page
            </Link>{" "}
            to follow its progress, or look it up any time with your email and order number.
          </span>
        </p>
      )}

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Button asChild size="lg" className="h-11 px-6">
          <Link href={orderLink}>{mine ? "View in my orders" : "Track this order"}</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="h-11 px-6">
          <Link href="/shop">Continue shopping</Link>
        </Button>
      </div>
    </div>
  )
}
