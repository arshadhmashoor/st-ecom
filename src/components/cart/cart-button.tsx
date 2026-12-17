"use client"

import { ShoppingBagIcon } from "lucide-react"
import Link from "next/link"

import { CartLineItem } from "@/components/cart/cart-line-item"
import { FreeShippingMeter } from "@/components/cart/free-shipping-meter"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useCart, useCartSheet } from "@/lib/client/cart"
import { formatPrice } from "@/lib/money"

/** Header cart icon with a count badge; opens the cart drawer. */
/** `taxEnabled`: whether checkout adds tax, so the drawer can say so. */
export function CartButton({ taxEnabled = false }: { taxEnabled?: boolean }) {
  const { lines, count, subtotalCents } = useCart()
  const { open, setOpen } = useCartSheet()
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button
        variant="ghost"
        size="icon"
        className="relative hover:text-brand"
        aria-label={count ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart"}
        onClick={() => setOpen(true)}
      >
        <ShoppingBagIcon className="size-4.5" />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.6rem] leading-4 font-semibold text-primary-foreground">
            {count}
          </span>
        )}
      </Button>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b border-border">
          <SheetTitle className="font-heading text-2xl font-normal">Your cart</SheetTitle>
          <SheetDescription>
            {count ? `${count} item${count === 1 ? "" : "s"}` : "Nothing here yet"}
          </SheetDescription>
        </SheetHeader>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-secondary">
              <ShoppingBagIcon className="size-6 text-brand" strokeWidth={1.5} />
            </span>
            <p className="max-w-60 text-sm text-muted-foreground">
              Your cart is empty. Chargers, cases and earbuds are waiting.
            </p>
            <Button asChild onClick={close}>
              <Link href="/shop">Start shopping</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4">
              <div className="pt-4">
                <FreeShippingMeter subtotalCents={subtotalCents} />
              </div>
              <ul className="divide-y divide-border">
                {lines.map((line) => (
                  <CartLineItem key={line.variantId} line={line} compact onNavigate={close} />
                ))}
              </ul>
            </div>
            <SheetFooter className="border-t border-border bg-card/60">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="text-base font-semibold">{formatPrice(subtotalCents)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {taxEnabled ? "Shipping and tax are calculated at checkout." : "Shipping is calculated at checkout."}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button variant="outline" size="lg" className="h-11" asChild onClick={close}>
                  <Link href="/cart">View cart</Link>
                </Button>
                <Button size="lg" className="h-11" asChild onClick={close}>
                  <Link href="/checkout">Checkout</Link>
                </Button>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
