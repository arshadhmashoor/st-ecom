import { z } from "zod"

import { addressSchema } from "@/lib/validation"

/** Checkout input and its problems, shared by the checkout form and the action that places orders. */

export const MAX_PER_LINE = 10
export const MAX_LINES = 30
/**
 * The largest order that can be placed online (Rs. 10,000,000). Order totals are stored as 32-bit
 * cents, which top out near Rs. 21 million, so this keeps a full cart well inside that.
 */
export const MAX_ORDER_CENTS = 1_000_000_000

export const checkoutSchema = z.object({
  /** Guests only: a signed-in shopper's order goes to their account email. */
  email: z.string().trim().max(254).optional(),
  address: addressSchema,
  shippingMethod: z.enum(["standard", "express"]),
  /** Signed-in shoppers can keep this address as their default. */
  saveAddress: z.boolean().default(false),
  /** The total the shopper saw; checkout stops if tax settings changed it since. */
  expectedTotalCents: z.number().int().min(0),
  lines: z
    .array(
      z.object({
        variantId: z.uuid(),
        quantity: z.number().int().min(1).max(MAX_PER_LINE),
        /** The price the shopper saw; checkout stops if it has changed since. */
        unitPriceCents: z.number().int().min(0),
      })
    )
    .min(1, "Your cart is empty.")
    .max(MAX_LINES, `A cart can hold up to ${MAX_LINES} different items.`),
})

export type CheckoutInput = z.input<typeof checkoutSchema>

export const emailSchema = z.email("Enter a valid email address.")

/** Why a cart line can't be bought as it is. The cart fixes itself from these and the shopper reviews it. */
export type CartIssue = {
  variantId: string
  name: string
  kind: "unavailable" | "stock" | "price"
  /** For "stock": how many are left. */
  available?: number
  /** For "price": the current price. */
  unitPriceCents?: number
}

export function describeIssue(issue: CartIssue) {
  if (issue.kind === "unavailable") return `${issue.name} is no longer available and was removed.`
  if (issue.kind === "price") return `The price of ${issue.name} has changed.`
  return issue.available
    ? `Only ${issue.available} of ${issue.name} left, so the quantity was lowered.`
    : `${issue.name} just sold out and was removed.`
}
