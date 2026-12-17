import "server-only"

import { schema, type Tx } from "@/db"
import { formatPrice } from "@/lib/money"

/**
 * Transactional emails. Every message is written to the outbox (email_log), which customers see on
 * their order page and admins on /admin/emails. Delivery through Resend is not connected yet, so
 * messages are "logged" rather than "sent".
 */

type OrderRef = { id: string; orderNumber: string; email: string; customerName: string; userId: string | null }

type Message = { template: (typeof schema.emailTemplate.enumValues)[number]; subject: string; preview: string }

const first = (name: string) => name.split(" ")[0] || name

export const orderEmails = {
  confirmation: (o: OrderRef & { totalCents: number }): Message => ({
    template: "order-confirmation",
    subject: `Your order ${o.orderNumber} is confirmed`,
    preview: `Thanks, ${first(o.customerName)}! We've received your payment of ${formatPrice(o.totalCents)} and we're getting your order ready.`,
  }),
  shipped: (o: OrderRef, carrier: string, trackingNumber: string): Message => ({
    template: "order-shipped",
    subject: `Order ${o.orderNumber} is on its way`,
    preview: `Good news, ${first(o.customerName)}: your order shipped with ${carrier}. Tracking number ${trackingNumber}.`,
  }),
  delivered: (o: OrderRef): Message => ({
    template: "order-delivered",
    subject: `Order ${o.orderNumber} was delivered`,
    preview: "Your order was delivered. We hope you love it! Reply to this email if anything isn't right.",
  }),
  refunded: (o: OrderRef, amountCents: number, cancelled = false): Message => ({
    template: "order-refunded",
    subject: cancelled ? `Order ${o.orderNumber} was cancelled` : `Refund for order ${o.orderNumber}`,
    preview: `${cancelled ? "Your order was cancelled and " : "We've refunded "}${
      cancelled ? `${formatPrice(amountCents)} was refunded` : formatPrice(amountCents)
    } to your original payment method. It can take 5–10 days to appear.`,
  }),
}

/** Adds an order email to the outbox, inside the caller's transaction. */
export async function recordOrderEmail(tx: Tx, order: OrderRef, message: Message) {
  await tx.insert(schema.emailLog).values({
    toAddress: order.email,
    subject: message.subject,
    template: message.template,
    orderId: order.id,
    userId: order.userId,
    status: "logged",
    preview: message.preview,
  })
}
