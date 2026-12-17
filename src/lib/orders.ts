import type { OrderStatus } from "@/lib/types"

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  partially_refunded: "Partly refunded",
}

/** Badge colour classes per status. */
export const orderStatusTone: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  paid: "bg-sky-100 text-sky-900",
  processing: "bg-violet-100 text-violet-900",
  shipped: "bg-indigo-100 text-indigo-900",
  delivered: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-stone-200 text-stone-700",
  refunded: "bg-rose-100 text-rose-900",
  partially_refunded: "bg-orange-100 text-orange-900",
}

/** The forward path an order normally takes; the timeline shows these steps. */
export const fulfilmentSteps: OrderStatus[] = ["paid", "processing", "shipped", "delivered"]

/**
 * The single source of truth for which status changes an admin may make (PLAN.md §2).
 * Refunds happen through the refund dialog, not this control.
 */
export function allowedTransitions(status: OrderStatus): OrderStatus[] {
  switch (status) {
    case "pending":
      return ["cancelled"]
    case "paid":
      return ["processing", "cancelled"]
    case "processing":
      return ["shipped", "cancelled"]
    case "shipped":
      return ["delivered"]
    default:
      return []
  }
}

export function canRefund(status: OrderStatus): boolean {
  return ["paid", "processing", "shipped", "delivered", "partially_refunded"].includes(status)
}

export const PAID_STATUSES: OrderStatus[] = ["paid", "processing", "shipped", "delivered", "refunded", "partially_refunded"]
