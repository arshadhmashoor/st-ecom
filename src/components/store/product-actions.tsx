"use client"

import { HeartIcon, ShoppingBagIcon } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { addToCart, openCartSheet } from "@/lib/client/cart"
import { hydrateWishlist, markSaved, useWishlistState } from "@/lib/client/wishlist"
import type { ProductSummary } from "@/lib/types"
import { cn } from "@/lib/utils"
import { setWishlisted } from "@/server/actions/wishlist"

/** Quick add from a product card: adds the default variant and opens the cart drawer. */
export function AddToCartButton({ product, className }: { product: ProductSummary; className?: string }) {
  const v = product.defaultVariant
  const soldOut = !product.inStock || v.stock === 0
  return (
    <Button
      variant="secondary"
      disabled={soldOut}
      className={cn("h-9 w-full text-xs font-semibold tracking-[0.14em] uppercase", className)}
      onClick={() => {
        addToCart({
          variantId: v.id,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          variantName: v.name,
          sku: v.sku,
          image: product.image,
          unitPriceCents: v.priceCents,
          maxQuantity: v.stock,
        })
        openCartSheet()
      }}
    >
      <ShoppingBagIcon data-icon="inline-start" />
      {soldOut ? "Sold out" : "Add to cart"}
    </Button>
  )
}

export function WishlistButton({
  productId,
  productName,
  className,
  variant = "floating",
}: {
  productId: string
  productName: string
  className?: string
  variant?: "floating" | "outline"
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { status, ids } = useWishlistState()
  const [busy, setBusy] = useState(false)
  const saved = ids.includes(productId)

  const askToSignIn = () =>
    toast("Sign in to save items", {
      description: "Your wishlist is kept with your account, on every device.",
      action: { label: "Sign in", onClick: () => router.push(`/sign-in?next=${encodeURIComponent(pathname)}`) },
    })

  async function toggle() {
    if (status === "guest") return askToSignIn()
    if (status === "loading" || busy) return
    const next = !saved
    markSaved(productId, next)
    setBusy(true)
    const result = await setWishlisted({ productId, saved: next }).catch(() => null)
    setBusy(false)
    if (!result?.ok) {
      markSaved(productId, !next)
      if (result?.error === "signin") {
        hydrateWishlist({ status: "guest", ids: [] })
        return askToSignIn()
      }
      toast.error("Couldn't update your wishlist", { description: result?.error ?? "Check your connection and try again." })
      return
    }
    toast(next ? "Saved to your wishlist" : "Removed from your wishlist", {
      description: productName,
      action: next ? { label: "View", onClick: () => router.push("/account/wishlist") } : undefined,
    })
  }
  return (
    <Button
      variant={variant === "outline" ? "outline" : "ghost"}
      size={variant === "outline" ? "icon-lg" : "icon"}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
      className={cn(
        variant === "floating" && "rounded-full bg-card/85 shadow-sm backdrop-blur-sm hover:bg-card hover:text-brand",
        variant === "outline" && "size-11 hover:text-brand",
        className
      )}
      onClick={toggle}
    >
      <HeartIcon className={cn("size-4.5", saved && "fill-brand text-brand")} />
    </Button>
  )
}
