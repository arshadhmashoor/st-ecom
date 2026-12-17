"use server"

import { redirect } from "next/navigation"
import { z } from "zod"

import { orders } from "@/lib/mock/orders"

export type LookupState = { error?: string; fields?: { email?: string; orderNumber?: string } }

const schema = z.object({
  email: z.email("Enter the email you used at checkout."),
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^CR-\d{6}$/, "Order numbers look like CR-100123."),
})

/**
 * Guest order lookup. Both the email and the order number must match, and the response is the same
 * for "no such order" and "wrong email" so order numbers can't be probed.
 */
export async function lookupOrder(_prev: LookupState, formData: FormData): Promise<LookupState> {
  const raw = { email: String(formData.get("email") ?? ""), orderNumber: String(formData.get("orderNumber") ?? "") }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the details and try again.", fields: raw }
  }
  const order = orders.find(
    (o) => o.orderNumber === parsed.data.orderNumber && o.email.toLowerCase() === parsed.data.email.toLowerCase()
  )
  if (!order) {
    return { error: "We couldn't find an order with those details. Check your confirmation email.", fields: raw }
  }
  redirect(`/orders/${order.orderNumber}?token=${order.accessToken}`)
}
