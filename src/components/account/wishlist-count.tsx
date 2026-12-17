"use client"

import { useWishlistState } from "@/lib/client/wishlist"

/** The live count once the header has loaded the wishlist; the server's count until then. */
export function WishlistCount({ initial }: { initial: number }) {
  const { status, ids } = useWishlistState()
  return <>{status === "user" ? ids.length : initial}</>
}
