"use client"

import { HeartIcon, ShoppingBagIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// Demo-only actions: the real cart and wishlist (server actions + Neon) arrive in Milestones 3 and 5.

export function AddToCartButton({ productName, className }: { productName: string; className?: string }) {
  return (
    <Button
      variant="secondary"
      className={cn("w-full text-xs font-semibold tracking-[0.14em] uppercase", className)}
      onClick={() =>
        toast.success("Added to your cart", {
          description: `${productName}. This is a demo: the cart and checkout are coming next.`,
        })
      }
    >
      <ShoppingBagIcon data-icon="inline-start" />
      Add to cart
    </Button>
  )
}

export function WishlistButton({ productName, className }: { productName: string; className?: string }) {
  const [saved, setSaved] = useState(false)
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${productName} from wishlist` : `Save ${productName} to wishlist`}
      className={cn(
        "rounded-full bg-card/85 shadow-sm backdrop-blur-sm hover:bg-card hover:text-brand",
        className
      )}
      onClick={() => {
        setSaved((s) => !s)
        toast(saved ? "Removed from your wishlist" : "Saved to your wishlist", { description: productName })
      }}
    >
      <HeartIcon className={cn("size-4.5", saved && "fill-brand text-brand")} />
    </Button>
  )
}
