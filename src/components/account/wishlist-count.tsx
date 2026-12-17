"use client"

import { useWishlist } from "@/lib/client/wishlist"

export function WishlistCount() {
  return <>{useWishlist().length}</>
}
