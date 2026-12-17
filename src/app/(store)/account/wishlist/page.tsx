import type { Metadata } from "next"

import { WishlistView } from "@/components/account/wishlist-view"
import { requireUser } from "@/lib/auth/session"
import { getProductSummaries } from "@/server/queries/catalog"
import { getWishlistIds } from "@/server/queries/customer"

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } }

export default async function WishlistPage() {
  const user = await requireUser("/account/wishlist")
  const products = await getProductSummaries(await getWishlistIds(user.id))
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl">Wishlist</h1>
        <p className="text-muted-foreground">Things you&apos;ve saved for later. We&apos;ll email you if they go on sale.</p>
      </header>
      <WishlistView products={products} />
    </div>
  )
}
