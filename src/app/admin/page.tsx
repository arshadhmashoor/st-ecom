import { AlertTriangleIcon, ArrowRightIcon } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { DashboardView, Panel } from "@/components/admin/dashboard-view"
import { OrderStatusBadge } from "@/components/orders/order-parts"
import { Button } from "@/components/ui/button"
import { formatDateTime } from "@/lib/format"
import { formatPrice } from "@/lib/money"
import { getDashboard } from "@/server/queries/analytics"

export const metadata: Metadata = { title: "Dashboard" }

export default async function AdminDashboardPage() {
  const { daily, ranges, lowStock, lowStockSummary, recentOrders } = await getDashboard()

  return (
    <DashboardView daily={daily} ranges={ranges}>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel
          title="Low stock"
          description={`${lowStockSummary.soldOut} variants sold out · ${lowStockSummary.runningLow} running low`}
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/inventory?filter=low">
                Inventory
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
          }
        >
          <ul className="divide-y divide-border">
            {lowStock.map((v) => (
              <li key={v.sku} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <Image src={v.image} alt="" width={36} height={36} className="size-9 rounded-md bg-muted object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{v.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {v.variant} · {v.sku}
                  </p>
                </div>
                {v.stock === 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                    <AlertTriangleIcon className="size-3" aria-hidden />
                    Sold out
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                    <AlertTriangleIcon className="size-3" aria-hidden />
                    {v.stock} left
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Latest orders"
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/orders">
                All orders
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
          }
        >
          <ul className="divide-y divide-border">
            {recentOrders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {o.orderNumber} <span className="font-normal text-muted-foreground">· {o.customerName}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</p>
                  </div>
                  <OrderStatusBadge status={o.status} className="hidden sm:inline-flex" />
                  <span className="w-20 text-right text-sm font-medium tabular-nums">{formatPrice(o.totalCents)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </DashboardView>
  )
}
