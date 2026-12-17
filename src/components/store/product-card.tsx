import Image from "next/image"
import Link from "next/link"

import { Price } from "@/components/store/price"
import { AddToCartButton, WishlistButton } from "@/components/store/product-actions"
import { Rating } from "@/components/store/rating"
import type { ProductSummary } from "@/lib/types"
import { cn } from "@/lib/utils"

const badgeTone: Record<NonNullable<ProductSummary["badge"]>, string> = {
  "Best seller": "bg-primary text-primary-foreground",
  New: "bg-primary text-primary-foreground",
  Sale: "bg-brand text-white",
  "Low stock": "bg-card text-foreground ring-1 ring-border",
  "Sold out": "bg-muted text-muted-foreground ring-1 ring-border",
}

export function ProductCard({
  product,
  className,
  priority,
}: {
  product: ProductSummary
  className?: string
  /** Eager-load the image (first row of a grid). */
  priority?: boolean
}) {
  const href = `/products/${product.slug}`

  return (
    <article className={cn("group flex flex-col", className)}>
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-secondary">
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0">
          <Image
            src={product.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            loading={priority ? "eager" : undefined}
            className={cn(
              "object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]",
              !product.inStock && "opacity-70 grayscale-35"
            )}
          />
        </Link>
        {product.badge && (
          <span
            className={cn(
              "absolute top-3 left-3 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.12em] uppercase",
              badgeTone[product.badge]
            )}
          >
            {product.badge}
          </span>
        )}
        <WishlistButton productId={product.id} productName={product.name} className="absolute top-2.5 right-2.5" />
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-[0.7rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">{product.brand}</p>
        <h3 className="mt-1 font-sans text-[0.95rem] leading-snug font-medium tracking-normal">
          <Link href={href} className="transition-colors hover:text-brand">
            {product.name}
          </Link>
        </h3>
        <Rating value={product.ratingAvg} count={product.ratingCount} className="mt-2" />
        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          <Price
            cents={product.priceCents}
            compareAtCents={product.compareAtPriceCents}
            from={product.hasPriceRange}
          />
          {product.colors.length > 0 && (
            <ul className="flex shrink-0 gap-1" aria-label="Colors">
              {product.colors.slice(0, 4).map((c) => (
                <li
                  key={c.name}
                  title={c.name}
                  className="size-3.5 rounded-full ring-1 ring-foreground/15"
                  style={{ backgroundColor: c.hex }}
                >
                  <span className="sr-only">{c.name}</span>
                </li>
              ))}
              {product.colors.length > 4 && (
                <li className="text-[0.7rem] leading-3.5 text-muted-foreground">+{product.colors.length - 4}</li>
              )}
            </ul>
          )}
        </div>
        <AddToCartButton product={product} className="mt-4" />
      </div>
    </article>
  )
}
