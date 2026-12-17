"use client"

import { createPersistentStore } from "./persistent-store"

// The demo account starts with a few saved items so the wishlist page isn't empty.
const wishlist = createPersistentStore<string[]>("crm-wishlist-v1", ["p3", "p28", "p16", "p36"])

export function useWishlist() {
  return wishlist.useStore()
}

/** Adds or removes a product and returns whether it is now saved. */
export function toggleWishlist(productId: string): boolean {
  const saved = !wishlist.get().includes(productId)
  wishlist.set((ids) => (saved ? [productId, ...ids] : ids.filter((id) => id !== productId)))
  return saved
}
