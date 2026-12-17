import { formatPrice } from "@/lib/money"
import type { EmailLogEntry, Order } from "@/lib/types"

import { demoUser } from "./customers"
import { orders } from "./orders"
import { addHours, daysAgo } from "./random"

/**
 * The email outbox. In Resend's sandbox only the store owner's inbox receives mail, so emails to
 * other customers are "logged" (kept here and shown in the app) rather than "sent".
 */
function entriesFor(order: Order): EmailLogEntry[] {
  const status = order.customerId === demoUser.id ? "sent" : "logged"
  const base = { to: order.email, orderNumber: order.orderNumber, status } as const
  const out: EmailLogEntry[] = []
  const first = order.customerName.split(" ")[0]
  if (order.paidAt) {
    out.push({
      ...base,
      id: `e-${order.id}-confirm`,
      template: "order-confirmation",
      subject: `Your order ${order.orderNumber} is confirmed`,
      createdAt: addHours(order.paidAt, 0.01),
      preview: `Thanks, ${first}! We've received your payment of ${formatPrice(order.totalCents)} and we're getting your order ready.`,
    })
  }
  if (order.shippedAt) {
    out.push({
      ...base,
      id: `e-${order.id}-shipped`,
      template: "order-shipped",
      subject: `Order ${order.orderNumber} is on its way`,
      createdAt: order.shippedAt,
      preview: `Good news, ${first}: your order shipped with ${order.carrier}. Tracking number ${order.trackingNumber}.`,
    })
  }
  if (order.deliveredAt) {
    out.push({
      ...base,
      id: `e-${order.id}-delivered`,
      template: "order-delivered",
      subject: `Order ${order.orderNumber} was delivered`,
      createdAt: order.deliveredAt,
      preview: `Your order was delivered. We hope you love it! Reply to this email if anything isn't right.`,
    })
  }
  if (order.refundedCents > 0) {
    const refundEvent = order.events.find((e) => e.status === "refunded" || e.status === "partially_refunded")
    out.push({
      ...base,
      id: `e-${order.id}-refund`,
      template: "order-refunded",
      subject: `Refund for order ${order.orderNumber}`,
      createdAt: refundEvent?.createdAt ?? order.createdAt,
      preview: `We've refunded ${formatPrice(order.refundedCents)} to your original payment method. It can take 5–10 days to appear.`,
    })
  }
  return out
}

const recent = orders.filter((o) => Date.parse(o.createdAt) > Date.parse(daysAgo(21)) || o.customerId === demoUser.id)

const extra: EmailLogEntry[] = [
  {
    id: "e-reset-1",
    to: demoUser.email,
    subject: "Reset your Ceylon Royal Mobile password",
    template: "password-reset",
    status: "sent",
    createdAt: daysAgo(33, 19, 12),
    preview: "Someone asked to reset the password for your account. If it was you, use the link below within 1 hour.",
  },
  {
    id: "e-failed-1",
    to: "bounced.address@example.com",
    subject: "Your order CR-100150 is confirmed",
    template: "order-confirmation",
    orderNumber: "CR-100150",
    status: "failed",
    createdAt: daysAgo(12, 14, 3),
    preview: "Delivery failed: the recipient's mailbox does not exist.",
  },
]

export const emailLog: EmailLogEntry[] = [...recent.flatMap(entriesFor), ...extra].sort(
  (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
)
