import { ChevronRightIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { OrderStatusBadge } from "@/components/orders/order-parts"
import { formatDate } from "@/lib/format"
import { formatPrice } from "@/lib/money"
import type { Order } from "@/lib/types"

export function OrderCard({ order, href }: { order: Order; href: string }) {
  const units = order.items.reduce((s, i) => s + i.quantity, 0)
  return (
    <Link
      href={href}
      className="group flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-foreground/25 sm:flex-row sm:items-center"
    >
      <div className="flex -space-x-3">
        {order.items.slice(0, 3).map((i) => (
          <span key={i.variantId} className="relative size-14 overflow-hidden rounded-xl bg-secondary ring-2 ring-card">
            <Image src={i.imageUrl} alt="" fill sizes="56px" className="object-cover" />
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{order.orderNumber}</p>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="truncate text-sm text-muted-foreground">
          {order.items.map((i) => i.productName).join(", ")}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatDate(order.createdAt)} · {units} item{units === 1 ? "" : "s"}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <p className="font-semibold">{formatPrice(order.totalCents)}</p>
        <ChevronRightIcon className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </div>
    </Link>
  )
}
