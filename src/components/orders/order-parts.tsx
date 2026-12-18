import { CheckIcon, CircleXIcon, ExternalLinkIcon, PackageCheckIcon, ReceiptIcon, RotateCcwIcon, TruckIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { formatDate, formatDateTime } from "@/lib/format"
import { formatPrice } from "@/lib/money"
import { fulfilmentSteps, orderStatusLabel, orderStatusTone } from "@/lib/orders"
import type { Address, Order, OrderStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", orderStatusTone[status], className)}>
      {orderStatusLabel[status]}
    </span>
  )
}

const stepIcon = { paid: ReceiptIcon, processing: PackageCheckIcon, shipped: TruckIcon, delivered: CheckIcon } as const

/** Horizontal progress for the normal path, plus the full event log below. */
export function OrderTimeline({ order, showLog = true }: { order: Order; showLog?: boolean }) {
  const reachedAt = (s: OrderStatus) => order.events.find((e) => e.status === s)?.createdAt
  const stopped = order.status === "cancelled" || order.status === "pending"

  return (
    <div className="space-y-6">
      {!stopped && (
        <ol className="grid grid-cols-4 gap-2">
          {fulfilmentSteps.map((s, i) => {
            const at = reachedAt(s)
            const Icon = stepIcon[s as keyof typeof stepIcon]
            return (
              <li key={s} className="relative flex flex-col items-center gap-2 text-center">
                {i > 0 && (
                  <span
                    aria-hidden
                    className={cn("absolute top-4.5 right-1/2 h-0.5 w-full -translate-y-1/2", at ? "bg-brand" : "bg-border")}
                  />
                )}
                <span
                  className={cn(
                    "relative flex size-9 items-center justify-center rounded-full border-2",
                    at ? "border-brand bg-brand text-white" : "border-border bg-card text-muted-foreground"
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <span className="text-xs font-medium">{orderStatusLabel[s]}</span>
                <span className="text-[0.7rem] text-muted-foreground">{at ? formatDate(at) : "Pending"}</span>
              </li>
            )
          })}
        </ol>
      )}
      {showLog && (
        <ol className="relative space-y-5 border-l border-border pl-6">
          {[...order.events].reverse().map((e, i) => {
            const Icon =
              e.status === "cancelled" ? CircleXIcon : e.status.includes("refund") ? RotateCcwIcon : CheckIcon
            return (
              <li key={`${e.status}-${i}`} className="relative">
                <span
                  className={cn(
                    "absolute top-0.5 -left-[2.05rem] flex size-5 items-center justify-center rounded-full ring-4 ring-background",
                    i === 0 ? "bg-brand text-white" : "bg-secondary text-muted-foreground"
                  )}
                >
                  <Icon className="size-3" />
                </span>
                <p className="text-sm font-medium">{orderStatusLabel[e.status]}</p>
                <p className="text-sm text-muted-foreground">{e.note}</p>
                <time dateTime={e.createdAt} className="text-xs text-muted-foreground">
                  {formatDateTime(e.createdAt)}
                </time>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

export function OrderItems({ order, linkProducts = true }: { order: Order; linkProducts?: boolean }) {
  return (
    <ul className="divide-y divide-border">
      {order.items.map((i) => (
        <li key={i.variantId} className="flex gap-4 py-4">
          <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-secondary sm:size-20">
            <Image src={i.imageUrl} alt="" fill sizes="80px" className="object-cover" />
          </span>
          <div className="min-w-0 flex-1">
            {linkProducts ? (
              <Link href={`/products/${i.productSlug}`} className="text-sm font-medium hover:text-brand">
                {i.productName}
              </Link>
            ) : (
              <p className="text-sm font-medium">{i.productName}</p>
            )}
            <p className="text-xs text-muted-foreground">
              {i.variantName} · SKU {i.sku}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {i.quantity} × {formatPrice(i.unitPriceCents)}
            </p>
          </div>
          <p className="text-sm font-medium">{formatPrice(i.unitPriceCents * i.quantity)}</p>
        </li>
      ))}
    </ul>
  )
}

export function OrderTotals({ order }: { order: Order }) {
  const rows = [
    { label: "Subtotal", value: formatPrice(order.subtotalCents) },
    {
      label: `Shipping (${order.shippingMethod === "express" ? "Express" : "Standard"})`,
      value: order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents),
    },
    // Shown only for orders that were charged tax (tax is off unless an admin turns it on).
    ...(order.taxCents > 0 ? [{ label: "Tax", value: formatPrice(order.taxCents) }] : []),
  ]
  return (
    <dl className="space-y-2 text-sm">
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between">
          <dt className="text-muted-foreground">{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
      <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
        <dt>Total</dt>
        <dd>{formatPrice(order.totalCents)}</dd>
      </div>
      {order.refundedCents > 0 && (
        <div className="flex justify-between text-rose-700">
          <dt>Refunded</dt>
          <dd>−{formatPrice(order.refundedCents)}</dd>
        </div>
      )}
    </dl>
  )
}

export function AddressBlock({ address }: { address: Address }) {
  return (
    <address className="text-sm leading-relaxed text-muted-foreground not-italic">
      <span className="text-foreground">{address.name}</span>
      <br />
      {address.line1}
      {address.line2 && (
        <>
          <br />
          {address.line2}
        </>
      )}
      <br />
      {address.city} {address.postalCode}
      <br />
      {address.state} District, {countryNames[address.country] ?? address.country}
    </address>
  )
}

const countryNames: Record<string, string> = { LK: "Sri Lanka", US: "United States" }

export function TrackingCard({ order }: { order: Order }) {
  if (!order.trackingNumber) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-secondary">
          <TruckIcon className="size-4.5 text-brand" />
        </span>
        <div>
          <p className="text-sm font-medium">
            {order.carrier} · {order.trackingNumber}
          </p>
          <p className="text-xs text-muted-foreground">
            {order.deliveredAt ? `Delivered ${formatDate(order.deliveredAt)}` : `Shipped ${formatDate(order.shippedAt!)}`}
          </p>
        </div>
      </div>
      {order.trackingUrl ? (
        <a
          href={order.trackingUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-brand"
        >
          Track package <ExternalLinkIcon className="size-3.5" />
        </a>
      ) : (
        <p className="text-xs text-muted-foreground">Track it with {order.carrier} using this number.</p>
      )}
    </div>
  )
}

/** The order page body shared by the account and the guest (emailed link) views. */
export function OrderDetail({ order }: { order: Order }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-8">
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="mb-6 font-sans text-sm font-semibold tracking-[0.18em] uppercase">Progress</h2>
          <OrderTimeline order={order} />
        </section>
        <TrackingCard order={order} />
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="font-sans text-sm font-semibold tracking-[0.18em] uppercase">
            Items ({order.items.reduce((s, i) => s + i.quantity, 0)})
          </h2>
          <OrderItems order={order} />
        </section>
      </div>
      <aside className="space-y-6">
        <section className="rounded-2xl bg-secondary/70 p-5 sm:p-6">
          <h2 className="mb-4 font-sans text-sm font-semibold tracking-[0.18em] uppercase">Summary</h2>
          <OrderTotals order={order} />
        </section>
        {order.shippingAddress && (
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="mb-3 font-sans text-sm font-semibold tracking-[0.18em] uppercase">Ship to</h2>
            <AddressBlock address={order.shippingAddress} />
          </section>
        )}
        <section className="rounded-2xl border border-border bg-card p-5 text-sm sm:p-6">
          <h2 className="mb-3 font-sans text-sm font-semibold tracking-[0.18em] uppercase">Payment</h2>
          <p className="text-muted-foreground">
            {order.stripePaymentIntentId ? "Card payment through Stripe (test mode)" : "Simulated test payment (no card)"}
          </p>
          <p className="mt-1 text-muted-foreground">Paid {order.paidAt ? formatDate(order.paidAt) : "—"}</p>
        </section>
      </aside>
    </div>
  )
}
