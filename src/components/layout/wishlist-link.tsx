"use client"

import { HeartIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { useWishlist } from "@/lib/client/wishlist"

export function WishlistLink() {
  const count = useWishlist().length
  return (
    <Button variant="ghost" size="icon" className="relative hidden hover:text-brand sm:inline-flex" asChild>
      <Link href="/account/wishlist" aria-label={count ? `Wishlist, ${count} saved` : "Wishlist"}>
        <HeartIcon className="size-4.5" />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[0.6rem] leading-4 font-semibold text-primary-foreground">
            {count}
          </span>
        )}
      </Link>
    </Button>
  )
}
