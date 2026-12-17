import { ArrowLeftIcon, MailIcon, RotateCcwIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { OrderDetail, OrderStatusBadge } from "@/components/orders/order-parts"
import { Button } from "@/components/ui/button"
import { formatDate, formatDateTime } from "@/lib/format"
import { requireUser } from "@/lib/auth/session"
import { getAccountOrder, getOrderEmails } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Order details", robots: { index: false } }

export default function AccountOrderPage({ params }: PageProps<"/account/orders/[orderNumber]">) {
  return (
    <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-3xl bg-secondary" />}>
      <AccountOrder params={params} />
    </Suspense>
  )
}

async function AccountOrder({ params }: Pick<PageProps<"/account/orders/[orderNumber]">, "params">) {
  const { orderNumber } = await params
  const user = await requireUser(`/account/orders/${orderNumber}`)
  // Customers only see orders from their own history.
  const order = await getAccountOrder(user.id, orderNumber)
  if (!order) notFound()
  const emails = await getOrderEmails(order.id)

  return (
    <div className="space-y-8">
      <Button variant="link" asChild className="h-auto px-0 text-muted-foreground">
        <Link href="/account/orders">
          <ArrowLeftIcon data-icon="inline-start" /> All orders
        </Link>
      </Button>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-4xl">{order.orderNumber}</h1>
            <OrderStatusBadge status={order.status} className="px-3 py-1 text-sm" />
          </div>
          <p className="text-sm text-muted-foreground">Placed {formatDate(order.createdAt)}</p>
        </div>
        {/* Returns are handled by the store team for now (self-service returns are planned after v1). */}
        <Button asChild variant="outline">
          <Link href="/legal/terms#shipping">
            <RotateCcwIcon data-icon="inline-start" /> Returns &amp; refunds
          </Link>
        </Button>
      </header>

      <OrderDetail order={order} />

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="mb-1 font-sans text-sm font-semibold tracking-[0.18em] uppercase">Emails about this order</h2>
        <p className="mb-4 text-sm text-muted-foreground">Every message we&apos;ve sent you, in case one went to spam.</p>
        <ul className="divide-y divide-border">
          {emails.map((e) => (
            <li key={e.id} className="flex gap-3 py-3.5">
              <MailIcon className="mt-0.5 size-4 shrink-0 text-brand" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{e.subject}</p>
                <p className="text-sm text-muted-foreground">{e.preview}</p>
              </div>
              <time dateTime={e.createdAt} className="hidden text-xs whitespace-nowrap text-muted-foreground sm:block">
                {formatDateTime(e.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
