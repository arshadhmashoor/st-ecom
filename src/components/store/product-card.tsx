import Image from "next/image"
import Link from "next/link"

import { AddToCartButton, WishlistButton } from "@/components/store/product-actions"
import { Rating } from "@/components/store/rating"
import type { MockProduct } from "@/lib/mock/catalog"
import { formatPrice } from "@/lib/money"
import { cn } from "@/lib/utils"

export function ProductCard({ product, className }: { product: MockProduct; className?: string }) {
  const href = `/products/${product.slug}`
  const onSale = product.compareAtPriceCents != null && product.compareAtPriceCents > product.priceCents

  return (
    <article className={cn("group flex flex-col", className)}>
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-secondary">
        <Link href={href} tabIndex={-1} aria-hidden>
          <Image
            src={product.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </Link>
        {(product.badge || onSale) && (
          <span className="absolute top-3 left-3 rounded-full bg-primary px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.12em] text-primary-foreground uppercase">
            {onSale ? "Sale" : product.badge}
          </span>
        )}
        <WishlistButton productName={product.name} className="absolute top-2.5 right-2.5" />
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-[0.7rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
          {product.brand}
        </p>
        <h3 className="mt-1 font-sans text-[0.95rem] leading-snug font-medium tracking-normal">
          <Link href={href} className="transition-colors hover:text-brand">
            {product.name}
          </Link>
        </h3>
        <Rating value={product.rating} count={product.reviewCount} className="mt-2" />
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <p className="flex items-baseline gap-2">
            <span className="font-semibold">{formatPrice(product.priceCents)}</span>
            {onSale && (
              <span className="text-sm text-muted-foreground line-through">
                <span className="sr-only">Was </span>
                {formatPrice(product.compareAtPriceCents!)}
              </span>
            )}
          </p>
          <ul className="flex gap-1" aria-label="Colors">
            {product.colors.map((c) => (
              <li
                key={c.name}
                title={c.name}
                className="size-3.5 rounded-full ring-1 ring-foreground/15"
                style={{ backgroundColor: c.hex }}
              >
                <span className="sr-only">{c.name}</span>
              </li>
            ))}
          </ul>
        </div>
        <AddToCartButton productName={product.name} className="mt-4" />
      </div>
    </article>
  )
}
