"use client"

import { CheckIcon, MailIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { useLastOrder } from "@/lib/client/last-order"
import { formatDate } from "@/lib/format"
import { formatPrice } from "@/lib/money"

export function CheckoutSuccess() {
  const order = useLastOrder()

  if (!order) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-16 text-center">
        <h1 className="text-4xl">No recent order</h1>
        <p className="text-muted-foreground">
          This page shows your order after checkout. Add something to your cart and check out to see it.
        </p>
        <Button asChild size="lg" className="h-11 px-6">
          <Link href="/shop">Browse the store</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 py-4">
      <div className="space-y-4 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckIcon className="size-8" strokeWidth={2.5} />
        </span>
        <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">Order confirmed</p>
        <h1 className="text-4xl text-balance sm:text-5xl">Thank you for your order</h1>
        <p className="text-muted-foreground">
          Order <strong className="text-foreground">{order.orderNumber}</strong> was placed on {formatDate(order.createdAt)}.
        </p>
        <p className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl bg-secondary/70 px-4 py-3 text-sm">
          <MailIcon className="size-4 shrink-0 text-brand" />
          {order.email ? `A confirmation is on its way to ${order.email}.` : "A confirmation is on its way to your inbox."}
        </p>
      </div>

      <section className="rounded-3xl border border-border bg-card p-6">
        <h2 className="font-sans text-sm font-semibold tracking-[0.18em] uppercase">What you ordered</h2>
        <ul className="divide-y divide-border">
          {order.lines.map((l) => (
            <li key={l.variantId} className="flex gap-4 py-4">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-secondary">
                <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium">{l.name}</p>
                <p className="text-xs text-muted-foreground">
                  {l.variantName} · Qty {l.quantity}
                </p>
              </div>
              <p className="text-sm font-medium">{formatPrice(l.unitPriceCents * l.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd>{formatPrice(order.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Shipping ({order.shippingMethod})</dt>
            <dd>{order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Tax</dt>
            <dd>{formatPrice(order.taxCents)}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>Total paid</dt>
            <dd>{formatPrice(order.totalCents)}</dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <Button asChild size="lg" className="h-11 px-6">
          <Link href="/account/orders">View my orders</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="h-11 px-6">
          <Link href="/shop">Continue shopping</Link>
        </Button>
      </div>
    </div>
  )
}
