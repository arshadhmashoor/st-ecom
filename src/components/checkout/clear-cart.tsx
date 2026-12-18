"use client"

import { useEffect } from "react"

import { clearCart } from "@/lib/client/cart"

/** Empties the cart once the receipt of a paid order is showing (the cart is kept while paying on Stripe). */
export function ClearCart() {
  useEffect(() => clearCart(), [])
  return null
}
