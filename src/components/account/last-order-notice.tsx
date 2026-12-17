"use client"

import { SparklesIcon } from "lucide-react"
import Link from "next/link"

import { useLastOrder } from "@/lib/client/last-order"
import { formatPrice } from "@/lib/money"

/** Shows the order placed with the demo checkout, which isn't part of the hard-coded order history. */
export function LastOrderNotice() {
  const order = useLastOrder()
  if (!order) return null
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand/30 bg-brand/5 p-4 text-sm">
      <SparklesIcon className="size-4 text-brand" />
      <p className="flex-1">
        Your demo order <strong>{order.orderNumber}</strong> ({formatPrice(order.totalCents)}) was received and is being
        prepared.
      </p>
      <Link href="/checkout/success" className="font-medium underline-offset-4 hover:underline">
        View receipt
      </Link>
    </div>
  )
}
