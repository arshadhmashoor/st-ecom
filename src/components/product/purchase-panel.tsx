"use client"

import { BellIcon, CheckIcon, ShoppingBagIcon, ZapIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { QuantityStepper } from "@/components/cart/quantity-stepper"
import { Price } from "@/components/store/price"
import { WishlistButton } from "@/components/store/product-actions"
import { Button } from "@/components/ui/button"
import { addToCart, MAX_PER_LINE, openCartSheet } from "@/lib/client/cart"
import { formatPrice } from "@/lib/money"
import { LOW_STOCK_THRESHOLD, productColors, productOptions, variantPrice } from "@/lib/product"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Variant picker + quantity + add to cart. Price, stock and SKU follow the selected variant. */
export function PurchasePanel({ product }: { product: Product }) {
  const router = useRouter()
  const colors = useMemo(() => productColors(product), [product])
  const options = useMemo(() => productOptions(product), [product])
  const initial = product.variants.find((v) => v.stock > 0) ?? product.variants[0]
  const [color, setColor] = useState(initial.color)
  const [option, setOption] = useState(initial.option)
  const [quantity, setQuantity] = useState(1)

  const variant =
    product.variants.find((v) => v.color === color && v.option === option) ??
    product.variants.find((v) => v.color === color) ??
    product.variants[0]
  const price = variantPrice(product, variant)
  const soldOut = variant.stock === 0
  const max = Math.max(1, Math.min(variant.stock, MAX_PER_LINE))

  const variantFor = (c?: string, o?: string) => product.variants.find((v) => v.color === c && v.option === o)

  function add(goToCart: boolean) {
    addToCart(
      {
        variantId: variant.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        variantName: variant.name,
        sku: variant.sku,
        image: product.media[0].url,
        unitPriceCents: price,
        maxQuantity: variant.stock,
      },
      quantity
    )
    if (goToCart) router.push("/cart")
    else openCartSheet()
  }

  return (
    <div className="space-y-6">
      <Price
        cents={price}
        compareAtCents={product.compareAtPriceCents && product.compareAtPriceCents > price ? product.compareAtPriceCents : undefined}
        className="text-2xl"
      />

      {colors.length > 0 && (
        <fieldset className="space-y-3">
          <legend className="text-sm">
            <span className="text-muted-foreground">Colour:</span> <span className="font-medium">{color}</span>
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {colors.map((c) => {
              const available = product.variants.some((v) => v.color === c.name && v.stock > 0)
              return (
                <button
                  key={c.name}
                  type="button"
                  aria-pressed={color === c.name}
                  aria-label={`${c.name}${available ? "" : " (sold out)"}`}
                  title={c.name}
                  onClick={() => {
                    setColor(c.name)
                    setQuantity(1)
                    // Keep the option if this colour has it, otherwise pick the first one in stock.
                    if (!variantFor(c.name, option)) {
                      setOption(product.variants.find((v) => v.color === c.name)?.option)
                    }
                  }}
                  className={cn(
                    "relative size-10 rounded-full ring-1 ring-foreground/15 ring-offset-2 ring-offset-background transition",
                    color === c.name && "ring-2 ring-foreground",
                    !available && "opacity-45"
                  )}
                  style={{ backgroundColor: c.hex }}
                >
                  {!available && (
                    <span className="absolute inset-0 m-auto h-px w-10 -rotate-45 bg-foreground/60" aria-hidden />
                  )}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      {options.length > 0 && (
        <fieldset className="space-y-3">
          <legend className="text-sm">
            <span className="text-muted-foreground">{product.optionLabel ?? "Option"}:</span>{" "}
            <span className="font-medium">{option}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {options.map((o) => {
              const v = variantFor(color, o)
              const exists = !!v
              const available = !!v && v.stock > 0
              return (
                <button
                  key={o}
                  type="button"
                  aria-pressed={option === o}
                  disabled={!exists}
                  onClick={() => {
                    setOption(o)
                    setQuantity(1)
                  }}
                  className={cn(
                    "min-w-16 rounded-lg border px-3.5 py-2 text-sm transition-colors",
                    option === o ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground/50",
                    !available && option !== o && "text-muted-foreground line-through decoration-foreground/40",
                    !exists && "cursor-not-allowed opacity-40"
                  )}
                >
                  {o}
                  {v?.priceCents && v.priceCents !== product.basePriceCents && option !== o && (
                    <span className="sr-only"> ({formatPrice(v.priceCents)})</span>
                  )}
                </button>
              )
            })}
          </div>
        </fieldset>
      )}

      <p className={cn("flex items-center gap-2 text-sm", soldOut ? "text-muted-foreground" : "text-emerald-700")}>
        {soldOut ? (
          "Sold out in this option"
        ) : variant.stock <= LOW_STOCK_THRESHOLD ? (
          <span className="flex items-center gap-2 text-brand">
            <ZapIcon className="size-4" /> Only {variant.stock} left: order soon
          </span>
        ) : (
          <>
            <CheckIcon className="size-4" /> In stock, ships in 1–2 business days
          </>
        )}
      </p>

      {soldOut ? (
        <div className="flex gap-3">
          <Button
            size="lg"
            variant="outline"
            className="h-12 flex-1"
            onClick={() => toast.success("We'll email you when it's back", { description: `${product.name}, ${variant.name}` })}
          >
            <BellIcon data-icon="inline-start" />
            Notify me when available
          </Button>
          <WishlistButton productId={product.id} productName={product.name} variant="outline" className="size-12" />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex gap-3">
            <QuantityStepper label={product.name} value={quantity} max={max} onChange={setQuantity} className="h-12" />
            <Button size="lg" className="h-12 flex-1 text-sm" onClick={() => add(false)}>
              <ShoppingBagIcon data-icon="inline-start" />
              Add to cart
            </Button>
            <WishlistButton productId={product.id} productName={product.name} variant="outline" className="size-12" />
          </div>
          <Button size="lg" variant="secondary" className="h-12 w-full text-sm" onClick={() => add(true)}>
            Buy now
          </Button>
        </div>
      )}

      <p className="text-xs text-muted-foreground">SKU {variant.sku}</p>
    </div>
  )
}
