"use client"

import { createPersistentStore } from "./persistent-store"

/**
 * The wishlist lives in the database (wishlist_items). This store mirrors the signed-in account's
 * saved ids for the hearts on product cards: the header seeds it on every page (WishlistSync) and
 * toggles update it optimistically while the server action runs.
 */
export type WishlistState = { status: "loading" | "guest" | "user"; ids: string[] }

const store = createPersistentStore<WishlistState>("crm-wishlist", { status: "loading", ids: [] }, { persist: false })

export const useWishlistState = () => store.useStore()
export const useWishlist = () => store.useStore().ids
export const hydrateWishlist = (state: WishlistState) => store.set(state)

/** Marks a product saved or not, keeping the most recent first. */
export function markSaved(productId: string, saved: boolean) {
  store.set((s) => ({
    ...s,
    ids: saved ? [productId, ...s.ids.filter((id) => id !== productId)] : s.ids.filter((id) => id !== productId),
  }))
}
