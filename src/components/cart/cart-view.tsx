"use client"

import { LockIcon, ShoppingBagIcon } from "lucide-react"
import Link from "next/link"

import { CartLineItem } from "@/components/cart/cart-line-item"
import { FreeShippingMeter } from "@/components/cart/free-shipping-meter"
import { Button } from "@/components/ui/button"
import { useCart } from "@/lib/client/cart"
import { formatPrice } from "@/lib/money"
import { freeShippingFrom } from "@/lib/shipping-copy"
import { formatTaxRate, isTaxCharged, NO_TAX, orderTotals, type TaxSettings } from "@/lib/pricing"

/** The cart page. Totals are an estimate with standard shipping; checkout prices it for real. */
export function CartView({ tax = NO_TAX }: { tax?: TaxSettings }) {
  const { lines, subtotalCents, count } = useCart()
  const { shippingCents, taxCents, totalCents } = orderTotals(subtotalCents, "standard", tax)

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 rounded-3xl border border-dashed border-border px-6 py-20 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-secondary">
          <ShoppingBagIcon className="size-6 text-brand" strokeWidth={1.5} />
        </span>
        <div className="space-y-2">
          <h2 className="text-3xl">Your cart is empty</h2>
          <p className="text-muted-foreground">Find something you love: delivery is free on orders of {freeShippingFrom} or more.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="lg" className="h-11 px-6">
            <Link href="/shop">Start shopping</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-11 px-6">
            <Link href="/account/wishlist">View wishlist</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14">
      <section aria-labelledby="cart-items">
        <h2 id="cart-items" className="sr-only">
          Items in your cart
        </h2>
        <FreeShippingMeter subtotalCents={subtotalCents} />
        <ul className="divide-y divide-border border-b border-border">
          {lines.map((line) => (
            <CartLineItem key={line.variantId} line={line} />
          ))}
        </ul>
        <Button variant="link" asChild className="mt-4 px-0">
          <Link href="/shop">← Continue shopping</Link>
        </Button>
      </section>

      <section id="checkout" aria-labelledby="summary-title" className="h-fit scroll-mt-32 space-y-5 rounded-3xl bg-secondary/70 p-6 lg:sticky lg:top-36">
        <h2 id="summary-title" className="text-2xl">
          Order summary
        </h2>

        <dl className="space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal ({count} {count === 1 ? "item" : "items"})</dt>
            <dd>{formatPrice(subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Standard shipping</dt>
            <dd>{shippingCents === 0 ? "Free" : formatPrice(shippingCents)}</dd>
          </div>
          {isTaxCharged(tax) && (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Tax ({formatTaxRate(tax.rateBps)})</dt>
              <dd>{formatPrice(taxCents)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>Estimated total</dt>
            <dd>{formatPrice(totalCents)}</dd>
          </div>
        </dl>

        <Button asChild size="lg" className="h-12 w-full text-sm">
          <Link href="/checkout">
            <LockIcon data-icon="inline-start" />
            Checkout securely
          </Link>
        </Button>
        <p className="text-center text-xs text-muted-foreground">Choose express delivery at checkout.</p>
      </section>
    </div>
  )
}
