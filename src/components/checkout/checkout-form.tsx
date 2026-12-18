"use client"

import { CreditCardIcon, FlaskConicalIcon, InfoIcon, LockIcon, ShoppingBagIcon, TriangleAlertIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react"

import { DistrictSelect } from "@/components/forms/district-select"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { siteConfig } from "@/config/site"
import { describeIssue, emailSchema } from "@/lib/checkout"
import { applyCartIssues, clearCart, useCart, type CartLine } from "@/lib/client/cart"
import { formatPrice } from "@/lib/money"
import { formatTaxRate, isTaxCharged, orderTotals, shippingFor, type ShippingMethod, type TaxSettings } from "@/lib/pricing"
import type { Address } from "@/lib/types"
import { addressSchema } from "@/lib/validation"
import { placeOrder } from "@/server/actions/checkout"

type Errors = Partial<Record<"email" | "name" | "line1" | "line2" | "city" | "state" | "postalCode", string>>

const noop = () => () => {}
/** False while hydrating: the cart lives in localStorage, which the server can't see. */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false)

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5 rounded-3xl border border-border bg-card p-6 sm:p-7" aria-labelledby={`step-${step}`}>
      <h2 id={`step-${step}`} className="flex items-center gap-3 text-xl">
        <span className="grid size-7 place-items-center rounded-full bg-secondary font-sans text-xs font-semibold">{step}</span>
        {title}
      </h2>
      {children}
    </section>
  )
}

/** What happened on Stripe's page, from the return and cancel links (?payment=…). */
const paymentNotices: Record<string, string> = {
  cancelled: "Payment cancelled. Nothing was charged, and your cart is just as you left it.",
  incomplete: "The payment wasn't completed, so nothing was charged. Your cart is just as you left it.",
  error:
    "We couldn't confirm your payment just now. If Stripe took it, your order is safe and its confirmation will follow; otherwise, try again.",
}

const lineLabel = (l: CartLine) => (l.variantName && l.variantName !== "Default" ? `${l.name} (${l.variantName})` : l.name)

/**
 * Contact, shipping address and delivery, then "Place order". The server re-prices the cart and
 * takes the stock; if anything changed meanwhile the cart updates itself and the shopper reviews it.
 * Tax appears only when the admin has turned it on. With Stripe connected the shopper then pays on
 * Stripe's page, and the cart is kept until the receipt opens.
 */
export function CheckoutForm({
  user,
  savedAddress,
  tax: initialTax,
  payments,
}: {
  user: { name: string; email: string } | null
  savedAddress?: Address
  tax: TaxSettings
  /** "stripe": pay on Stripe Checkout (test mode). "simulated": no Stripe keys, so a test payment is recorded. */
  payments: "stripe" | "simulated"
}) {
  const router = useRouter()
  const paymentNotice = paymentNotices[useSearchParams().get("payment") ?? ""]
  const [noticeDismissed, setNoticeDismissed] = useState(false)
  const hydrated = useHydrated()
  const { lines, subtotalCents, count } = useCart()
  const [method, setMethod] = useState<ShippingMethod>("standard")
  const [saveAsDefault, setSaveAsDefault] = useState(!savedAddress)
  const [errors, setErrors] = useState<Errors>({})
  const [problem, setProblem] = useState<{ error: string; details: string[] } | null>(null)
  const [placing, setPlacing] = useState(false)
  const [placed, setPlaced] = useState(false)
  // Updated by checkout if the admin changes the tax setting while this page is open.
  const [tax, setTax] = useState(initialTax)

  const { shippingCents, taxCents, totalCents } = orderTotals(subtotalCents, method, tax)

  // Coming back with the browser's Back button from Stripe restores this page from memory: show the form again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setPlaced(false)
    window.addEventListener("pageshow", onShow)
    return () => window.removeEventListener("pageshow", onShow)
  }, [])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const get = (k: string) => String(data.get(k) ?? "")
    const address = {
      name: get("name"),
      line1: get("line1"),
      line2: get("line2"),
      city: get("city"),
      state: get("state"),
      postalCode: get("postalCode"),
      country: "LK" as const,
    }

    const next: Errors = {}
    if (!user && !emailSchema.safeParse(get("email").trim()).success) next.email = "Enter a valid email address."
    const checked = addressSchema.safeParse(address)
    if (!checked.success) {
      for (const issue of checked.error.issues) {
        const key = issue.path[0] as keyof Errors
        next[key] ??= issue.message
      }
    }
    setErrors(next)
    if (Object.keys(next).length) {
      const first = Object.keys(next)[0]
      document.getElementById(`checkout-${first}`)?.focus()
      return
    }

    setProblem(null)
    setNoticeDismissed(true)
    setPlacing(true)
    try {
      const res = await placeOrder({
        email: user ? undefined : get("email").trim(),
        address,
        shippingMethod: method,
        saveAddress: !!user && saveAsDefault,
        expectedTotalCents: totalCents,
        lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, unitPriceCents: l.unitPriceCents })),
      })
      if (!res.ok) {
        const names = new Map(lines.map((l) => [l.variantId, lineLabel(l)]))
        const details = (res.issues ?? []).map((i) => describeIssue({ ...i, name: names.get(i.variantId) ?? i.name }))
        if (res.issues) applyCartIssues(res.issues)
        if (res.tax) setTax(res.tax)
        setProblem({ error: res.error, details })
        window.scrollTo({ top: 0, behavior: "smooth" })
        return
      }
      setPlaced(true)
      if (res.data.paymentUrl) {
        // Off to Stripe. The cart stays until the receipt opens, in case the shopper comes back without paying.
        window.location.assign(res.data.paymentUrl)
        return
      }
      router.push(`/checkout/success?order=${res.data.orderNumber}&token=${encodeURIComponent(res.data.token)}`)
      clearCart()
    } catch {
      setProblem({ error: "Couldn't reach the store. Check your connection and try again: you haven't been charged.", details: [] })
    } finally {
      setPlacing(false)
    }
  }

  if (!hydrated || placed) {
    return placed ? (
      <div className="flex flex-col items-center gap-4 py-24 text-center" role="status">
        <Spinner className="size-8 text-brand" />
        <p className="text-lg">{payments === "stripe" ? "Taking you to Stripe's secure payment page…" : "Order placed. Opening your receipt…"}</p>
      </div>
    ) : (
      <CheckoutSkeleton />
    )
  }

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 rounded-3xl border border-dashed border-border px-6 py-20 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-secondary">
          <ShoppingBagIcon className="size-6 text-brand" strokeWidth={1.5} />
        </span>
        <div className="space-y-2">
          <h2 className="text-3xl">Your cart is empty</h2>
          {problem ? (
            <p className="text-muted-foreground">{problem.details[0] ?? problem.error}</p>
          ) : (
            <p className="text-muted-foreground">Add something to your cart to check out.</p>
          )}
        </div>
        <Button asChild size="lg" className="h-11 px-6">
          <Link href="/shop">Start shopping</Link>
        </Button>
      </div>
    )
  }

  const err = (k: keyof Errors) => (errors[k] ? [{ message: errors[k] }] : undefined)
  const input = (
    key: keyof Errors,
    label: string,
    props: React.ComponentProps<typeof Input> = {}
  ) => (
    <Field data-invalid={!!errors[key]}>
      <FieldLabel htmlFor={`checkout-${key}`}>{label}</FieldLabel>
      <Input
        id={`checkout-${key}`}
        name={key}
        aria-invalid={!!errors[key]}
        className="h-11"
        onChange={() => errors[key] && setErrors((e) => ({ ...e, [key]: undefined }))}
        {...props}
      />
      <FieldError errors={err(key)} />
    </Field>
  )

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_26rem] lg:gap-12">
      <div className="min-w-0 space-y-6">
        {!problem && paymentNotice && !noticeDismissed && (
          <div role="status" className="flex gap-3 rounded-2xl border border-border bg-secondary/70 p-4 text-sm">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-brand" />
            <p className="font-medium">{paymentNotice}</p>
          </div>
        )}
        {problem && (
          <div role="alert" className="flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div className="space-y-1">
              <p className="font-medium">{problem.error}</p>
              {problem.details.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                  {problem.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <Section step={1} title="Contact">
          {user ? (
            <p className="text-sm">
              Signed in as <span className="font-medium">{user.name}</span>{" "}
              <span className="text-muted-foreground">({user.email})</span>. Your order and its emails go to this account.
            </p>
          ) : (
            <>
              {input("email", "Email", { type: "email", autoComplete: "email", placeholder: "you@example.com" })}
              <p className="text-sm text-muted-foreground">
                We&apos;ll send your receipt and tracking here.{" "}
                <Link href="/sign-in?next=/checkout" className="font-medium text-foreground underline-offset-4 hover:underline">
                  Sign in
                </Link>{" "}
                to keep this order in your account.
              </p>
            </>
          )}
        </Section>

        <Section step={2} title="Shipping address">
          {input("name", "Full name", { autoComplete: "name", defaultValue: savedAddress?.name ?? user?.name })}
          {input("line1", "Street address", {
            autoComplete: "address-line1",
            placeholder: "No. 25, Galle Road",
            defaultValue: savedAddress?.line1,
          })}
          {input("line2", "Apartment, floor or landmark (optional)", {
            autoComplete: "address-line2",
            placeholder: "e.g. 3rd floor, near the clock tower",
            defaultValue: savedAddress?.line2,
          })}
          <div className="grid gap-5 sm:grid-cols-[1fr_10rem_8rem]">
            {input("city", "City or town", { autoComplete: "address-level2", placeholder: "Colombo 03", defaultValue: savedAddress?.city })}
            <Field data-invalid={!!errors.state}>
              <FieldLabel htmlFor="checkout-state">District</FieldLabel>
              <DistrictSelect
                id="checkout-state"
                name="state"
                autoComplete="address-level1"
                aria-invalid={!!errors.state}
                defaultValue={savedAddress?.state}
                onChange={() => errors.state && setErrors((e) => ({ ...e, state: undefined }))}
              />
              <FieldError errors={err("state")} />
            </Field>
            {input("postalCode", "Postal code", {
              autoComplete: "postal-code",
              inputMode: "numeric",
              placeholder: "00300",
              maxLength: 5,
              defaultValue: savedAddress?.postalCode,
            })}
          </div>
          <p className="text-xs text-muted-foreground">We deliver anywhere in {siteConfig.country.name}.</p>
          {user && (
            <div className="flex items-center gap-2.5">
              <Checkbox id="save-address" checked={saveAsDefault} onCheckedChange={(v) => setSaveAsDefault(v === true)} />
              <Label htmlFor="save-address" className="font-normal">
                {savedAddress ? "Make this my default address" : "Save as my default address"}
              </Label>
            </div>
          )}
        </Section>

        <Section step={3} title="Delivery">
          <RadioGroup value={method} onValueChange={(v) => setMethod(v as ShippingMethod)} className="gap-2" aria-label="Delivery speed">
            {siteConfig.shipping.options.map((o) => {
              const cost = shippingFor(subtotalCents, o.id)
              return (
                <Label
                  key={o.id}
                  htmlFor={`ship-${o.id}`}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-4 font-normal has-data-[state=checked]:border-foreground"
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
        </Section>

        <Section step={4} title="Payment">
          {payments === "stripe" ? (
            <div className="space-y-3 text-sm">
              <div className="flex gap-3 rounded-2xl bg-secondary/70 p-4">
                <CreditCardIcon className="mt-0.5 size-4 shrink-0 text-brand" />
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">You&apos;ll pay on Stripe&apos;s secure page</span> after you
                  continue. Your card details go to Stripe, never to this store.
                </p>
              </div>
              <div className="flex gap-3 rounded-2xl border border-dashed border-border p-4">
                <FlaskConicalIcon className="mt-0.5 size-4 shrink-0 text-brand" />
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Test mode:</span> no real money moves. Pay with the test card{" "}
                  <span className="font-mono text-foreground">4242 4242 4242 4242</span>, any future expiry date and any
                  CVC.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex gap-3 rounded-2xl bg-secondary/70 p-4 text-sm">
              <FlaskConicalIcon className="mt-0.5 size-4 shrink-0 text-brand" />
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">Test mode: no payment details needed.</span> This is a
                portfolio store, so placing an order records a simulated test payment. No card is charged and nothing ships.
              </p>
            </div>
          )}
        </Section>
      </div>

      <aside className="h-fit space-y-5 rounded-3xl bg-secondary/70 p-6 lg:sticky lg:top-36" aria-labelledby="summary-title">
        <div className="flex items-baseline justify-between">
          <h2 id="summary-title" className="text-2xl">
            Order summary
          </h2>
          <Link href="/cart" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Edit cart
          </Link>
        </div>
        <ul className="divide-y divide-border">
          {lines.map((l) => (
            <li key={l.variantId} className="flex gap-3 py-3">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-card">
                <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />
                <span className="absolute top-1 right-1 grid min-w-5 place-items-center rounded-full bg-foreground px-1 text-[0.65rem] font-semibold text-background tabular-nums">
                  {l.quantity}
                </span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium">{l.name}</p>
                <p className="text-xs text-muted-foreground">{l.variantName}</p>
              </div>
              <p className="text-sm font-medium tabular-nums">{formatPrice(l.unitPriceCents * l.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal ({count} {count === 1 ? "item" : "items"})</dt>
            <dd className="tabular-nums">{formatPrice(subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="tabular-nums">{shippingCents === 0 ? "Free" : formatPrice(shippingCents)}</dd>
          </div>
          {isTaxCharged(tax) && (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Tax ({formatTaxRate(tax.rateBps)})</dt>
              <dd className="tabular-nums">{formatPrice(taxCents)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(totalCents)}</dd>
          </div>
        </dl>
        <Button type="submit" size="lg" className="h-12 w-full text-sm" disabled={placing}>
          {placing ? <Spinner data-icon="inline-start" /> : <LockIcon data-icon="inline-start" />}
          {placing
            ? payments === "stripe"
              ? "Opening secure payment…"
              : "Placing your order…"
            : payments === "stripe"
              ? `Continue to payment · ${formatPrice(totalCents)}`
              : `Place order · ${formatPrice(totalCents)}`}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          By placing an order you agree to the{" "}
          <Link href="/legal/terms" className="underline underline-offset-4 hover:text-foreground">
            terms
          </Link>
          .
        </p>
      </aside>
    </form>
  )
}

export function CheckoutSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_26rem] lg:gap-12" aria-hidden>
      <div className="space-y-6">
        <Skeleton className="h-40 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
        <Skeleton className="h-48 rounded-3xl" />
      </div>
      <Skeleton className="h-[28rem] rounded-3xl" />
    </div>
  )
}
