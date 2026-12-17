"use client"

import { LockIcon, ShoppingBagIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { CartLineItem } from "@/components/cart/cart-line-item"
import { FreeShippingMeter } from "@/components/cart/free-shipping-meter"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { siteConfig } from "@/config/site"
import { clearCart, shippingFor, useCart } from "@/lib/client/cart"
import { saveLastOrder } from "@/lib/client/last-order"
import { formatPrice } from "@/lib/money"

const TAX_RATE = 0.07

/** `email` is the signed-in shopper's; guests give theirs on the Stripe page. */
export function CartView({ email = "" }: { email?: string }) {
  const router = useRouter()
  const { lines, subtotalCents, count } = useCart()
  const [method, setMethod] = useState<"standard" | "express">("standard")
  const [redirecting, setRedirecting] = useState(false)

  const shippingCents = shippingFor(subtotalCents, method)
  const taxCents = Math.round(subtotalCents * TAX_RATE)
  const totalCents = subtotalCents + shippingCents + taxCents

  function checkout() {
    setRedirecting(true)
    // The real flow re-prices on the server, reserves stock and redirects to Stripe Checkout.
    // The demo creates the order locally and goes straight to the success page.
    window.setTimeout(() => {
      const orderNumber = `CR-${100400 + (Date.now() % 9000)}`
      saveLastOrder({
        orderNumber,
        email,
        createdAt: new Date().toISOString(),
        lines,
        subtotalCents,
        shippingCents,
        taxCents,
        totalCents,
        shippingMethod: method,
      })
      clearCart()
      router.push(`/checkout/success?session_id=cs_test_${orderNumber.slice(3)}`)
    }, 1600)
  }

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 rounded-3xl border border-dashed border-border px-6 py-20 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-secondary">
          <ShoppingBagIcon className="size-6 text-brand" strokeWidth={1.5} />
        </span>
        <div className="space-y-2">
          <h2 className="text-3xl">Your cart is empty</h2>
          <p className="text-muted-foreground">Find something you love: there&apos;s free shipping on orders over $100.</p>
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

        <fieldset className="space-y-2.5">
          <legend className="mb-2 text-sm font-medium">Delivery</legend>
          <RadioGroup value={method} onValueChange={(v) => setMethod(v as typeof method)} className="gap-2">
            {siteConfig.shipping.options.map((o) => {
              const cost = shippingFor(subtotalCents, o.id)
              return (
                <Label
                  key={o.id}
                  htmlFor={`ship-${o.id}`}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card p-3.5 font-normal has-data-[state=checked]:border-foreground"
                >
                  <RadioGroupItem id={`ship-${o.id}`} value={o.id} />
                  <span className="flex-1">
                    <span className="block text-sm font-medium">{o.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {o.minDays}–{o.maxDays} business days
                    </span>
                  </span>
                  <span className="text-sm font-medium">{cost === 0 ? "Free" : formatPrice(cost)}</span>
                </Label>
              )
            })}
          </RadioGroup>
        </fieldset>

        <dl className="space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal ({count} items)</dt>
            <dd>{formatPrice(subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd>{shippingCents === 0 ? "Free" : formatPrice(shippingCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Estimated tax</dt>
            <dd>{formatPrice(taxCents)}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatPrice(totalCents)}</dd>
          </div>
        </dl>

        <Button size="lg" className="h-12 w-full text-sm" onClick={checkout} disabled={redirecting}>
          <LockIcon data-icon="inline-start" />
          Checkout securely
        </Button>
        <div className="space-y-2 text-center text-xs text-muted-foreground">
          <p>Payments are handled by Stripe. You can pay by card, Apple Pay or Google Pay.</p>
          <p className="rounded-lg bg-card px-3 py-2">
            Demo store: use test card <span className="font-mono text-foreground">4242 4242 4242 4242</span>
          </p>
        </div>
      </section>

      <Dialog open={redirecting}>
        <DialogContent showCloseButton={false} className="sm:max-w-sm">
          <DialogHeader className="items-center text-center">
            <Spinner className="mb-2 size-8 text-brand" />
            <DialogTitle className="font-heading text-2xl font-normal">Taking you to Stripe</DialogTitle>
            <DialogDescription>
              Your cart is being priced and your items reserved. Payment happens on Stripe&apos;s secure checkout page.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  )
}
