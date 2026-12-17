"use client"

import { useEffect } from "react"

import { hydrateWishlist } from "@/lib/client/wishlist"

/** Rendered by the header's account slot: tells the hearts on the page what this visitor has saved. */
export function WishlistSync({ ids, signedIn }: { ids: string[]; signedIn: boolean }) {
  const key = ids.join(",")
  useEffect(() => {
    hydrateWishlist({ status: signedIn ? "user" : "guest", ids: key ? key.split(",") : [] })
  }, [key, signedIn])
  return null
}
