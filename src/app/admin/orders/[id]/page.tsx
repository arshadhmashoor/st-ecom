import { ArrowLeftIcon, ExternalLinkIcon, MailIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { OrderManager } from "@/components/admin/order-manager"
import { AddressBlock, OrderItems, OrderStatusBadge, OrderTimeline, OrderTotals, TrackingCard } from "@/components/orders/order-parts"
import { Button } from "@/components/ui/button"
import { siteConfig } from "@/config/site"
import { formatDate, formatDateTime } from "@/lib/format"
import { getCustomerHistory, getOrderById, getOrderEmails } from "@/server/queries/orders"

/** "Standard, 2–5 business days", from the store's shipping settings. */
function deliveryLabel(method: string) {
  const o = siteConfig.shipping.options.find((x) => x.id === method) ?? siteConfig.shipping.options[0]
  return `${o.label}, ${o.minDays}–${o.maxDays} business days`
}

export const metadata: Metadata = { title: "Order" }

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<div className="h-[48rem] animate-pulse rounded-2xl bg-secondary" />}>
      <AdminOrder params={params} />
    </Suspense>
  )
}

function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-5 sm:p-6 ${className ?? ""}`}>
      <h2 className="mb-4 font-sans text-sm font-semibold tracking-[0.18em] uppercase">{title}</h2>
      {children}
    </section>
  )
}

async function AdminOrder({ params }: Pick<PageProps<"/admin/orders/[id]">, "params">) {
  const { id } = await params
  const order = await getOrderById(id)
  if (!order) notFound()
  const [emails, history] = await Promise.all([getOrderEmails(order.id), getCustomerHistory(order)])
  const units = order.items.reduce((s, i) => s + i.quantity, 0)

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeftIcon className="size-4" />
          Orders
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl md:text-4xl">{order.orderNumber}</h1>
              <OrderStatusBadge status={order.status} className="px-3 py-1 text-sm" />
            </div>
            <p className="text-sm text-muted-foreground">
              Placed {formatDateTime(order.createdAt)} · {units} {units === 1 ? "item" : "items"}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href={`/orders/${order.orderNumber}?token=${order.accessToken}`} target="_blank">
              Customer&apos;s view
              <ExternalLinkIcon data-icon="inline-end" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_21rem]">
        <div className="min-w-0 space-y-6">
          <Section title="Items">
            <OrderItems order={order} />
            <div className="mt-2 border-t border-border pt-4">
              <OrderTotals order={order} />
            </div>
          </Section>
          <TrackingCard order={order} />
          <Section title="Timeline">
            <OrderTimeline order={order} />
          </Section>
          <Section title={`Emails (${emails.length})`}>
            {emails.length ? (
              <ul className="divide-y divide-border">
                {emails.map((e) => (
                  <li key={e.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary">
                      <MailIcon className="size-4 text-brand" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{e.subject}</p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{e.preview}</p>
                    </div>
                    <p className="hidden shrink-0 text-xs text-muted-foreground sm:block">{formatDateTime(e.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No emails yet. The confirmation goes out once payment clears.</p>
            )}
            <Link href="/admin/emails" className="mt-4 inline-block text-sm font-medium hover:text-brand">
              Open the email outbox
            </Link>
          </Section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <OrderManager
            order={{
              id: order.id,
              orderNumber: order.orderNumber,
              status: order.status,
              totalCents: order.totalCents,
              refundedCents: order.refundedCents,
              email: order.email,
              paidAt: order.paidAt,
              stripePaymentIntentId: order.stripePaymentIntentId,
            }}
          />
          <Section title="Customer">
            <p className="text-sm font-medium">{order.customerName}</p>
            <a href={`mailto:${order.email}`} className="text-sm break-all text-muted-foreground hover:text-foreground">
              {order.email}
            </a>
            <p className="mt-2 text-xs text-muted-foreground">
              {order.customerId ? "Account" : "Guest checkout"} · {history.orderCount}{" "}
              {history.orderCount === 1 ? "paid order" : "paid orders"} · first ordered {formatDate(history.firstOrderAt)}
            </p>
          </Section>
          <Section title="Ship to">
            {order.shippingAddress ? (
              <AddressBlock address={order.shippingAddress} />
            ) : (
              <p className="text-sm text-muted-foreground">No address on this order.</p>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              {deliveryLabel(order.shippingMethod)}
            </p>
          </Section>
        </aside>
      </div>
    </div>
  )
}
