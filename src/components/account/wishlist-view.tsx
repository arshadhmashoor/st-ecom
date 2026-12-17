"use client"

import { HeartIcon } from "lucide-react"
import Link from "next/link"

import { ProductCard } from "@/components/store/product-card"
import { Button } from "@/components/ui/button"
import { useWishlistState } from "@/lib/client/wishlist"
import type { ProductSummary } from "@/lib/types"

/** The account's saved products, from the server; items un-hearted on this page drop out right away. */
export function WishlistView({ products }: { products: ProductSummary[] }) {
  const { status, ids } = useWishlistState()
  const saved = status === "user" ? products.filter((p) => ids.includes(p.id)) : products

  if (saved.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border px-6 py-16 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-secondary">
          <HeartIcon className="size-6 text-brand" strokeWidth={1.5} />
        </span>
        <h2 className="text-2xl">Nothing saved yet</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Tap the heart on any product to save it here for later.
        </p>
        <Button asChild>
          <Link href="/shop">Browse the store</Link>
        </Button>
      </div>
    )
  }

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {saved.length} saved item{saved.length === 1 ? "" : "s"}
      </p>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3">
        {saved.map((p) => (
          <li key={p.id} className="flex">
            <ProductCard product={p} className="flex-1" />
          </li>
        ))}
      </ul>
    </>
  )
}
