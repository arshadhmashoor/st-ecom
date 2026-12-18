"use client"

import { RotateCcwIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { OrderStatusBadge } from "@/components/orders/order-parts"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { CARRIERS } from "@/lib/carriers"
import { formatPrice, parseAmount } from "@/lib/money"
import { allowedTransitions, canRefund, orderStatusLabel } from "@/lib/orders"
import type { OrderStatus } from "@/lib/types"
import { refundOrder, updateOrderStatus } from "@/server/actions/admin-orders"

const statusEmail: Partial<Record<OrderStatus, string>> = {
  shipped: "a shipping email with tracking",
  delivered: "a delivery email",
}

type OrderInfo = {
  id: string
  orderNumber: string
  status: OrderStatus
  totalCents: number
  refundedCents: number
  email: string
  paidAt?: string
  /** Set when the order was paid by card through Stripe. */
  stripePaymentIntentId?: string
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="mb-4 font-sans text-sm font-semibold tracking-[0.18em] uppercase">{title}</h2>
      {children}
    </section>
  )
}

export function OrderManager({ order }: { order: OrderInfo }) {
  const [status, setStatus] = useState<OrderStatus>(order.status)
  const [refunded, setRefunded] = useState(order.refundedCents)
  const next = allowedTransitions(status)
  const [target, setTarget] = useState<OrderStatus | "">("")
  const [carrier, setCarrier] = useState<string>(CARRIERS[0])
  const [tracking, setTracking] = useState("")
  const [note, setNote] = useState("")
  const [trackingError, setTrackingError] = useState("")
  const [saving, setSaving] = useState(false)

  async function updateStatus() {
    if (!target) return
    if (target === "shipped" && !/^[A-Z0-9]{8,30}$/i.test(tracking.trim())) {
      setTrackingError("Enter the courier's tracking number (8 to 30 letters and digits)")
      return
    }
    setSaving(true)
    const result = await updateOrderStatus(
      target === "shipped"
        ? { orderId: order.id, status: target, carrier, trackingNumber: tracking, note: note || undefined }
        : { orderId: order.id, status: target, note: note || undefined }
    ).catch(() => null)
    setSaving(false)
    if (!result?.ok) {
      toast.error(`Couldn't update ${order.orderNumber}`, { description: result?.error ?? "Check your connection and try again." })
      return
    }
    setStatus(target)
    if (target === "cancelled") setRefunded(order.totalCents)
    const email = statusEmail[target]
    toast.success(`${order.orderNumber} is now ${orderStatusLabel[target].toLowerCase()}`, {
      description: email ? `We emailed ${order.email} ${email}.` : target === "cancelled" ? "Items are back in stock." : undefined,
    })
    setTarget("")
    setNote("")
    setTracking("")
  }

  const refundable = order.totalCents - refunded

  return (
    <div className="space-y-6">
      <Card title="Fulfilment">
        <div className="mb-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Current status</span>
          <OrderStatusBadge status={status} />
        </div>
        {next.length ? (
          <div className="space-y-4">
            <Field>
              <FieldLabel htmlFor="next-status">Move to</FieldLabel>
              <Select value={target} onValueChange={(v) => (setTarget(v as OrderStatus), setTrackingError(""))}>
                <SelectTrigger id="next-status" className="h-10 w-full">
                  <SelectValue placeholder="Choose the next step" />
                </SelectTrigger>
                <SelectContent>
                  {next.map((s) => (
                    <SelectItem key={s} value={s}>
                      {orderStatusLabel[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            {target === "shipped" && (
              <div className="grid grid-cols-[9.5rem_1fr] gap-2">
                <Field>
                  <FieldLabel htmlFor="carrier">Courier</FieldLabel>
                  <Select value={carrier} onValueChange={setCarrier}>
                    <SelectTrigger id="carrier" className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CARRIERS.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field data-invalid={!!trackingError}>
                  <FieldLabel htmlFor="tracking">Tracking number</FieldLabel>
                  <Input
                    id="tracking"
                    value={tracking}
                    onChange={(e) => (setTracking(e.target.value), setTrackingError(""))}
                    placeholder="1Z999AA10123456784"
                    aria-invalid={!!trackingError}
                    className="h-10 font-mono text-xs uppercase"
                  />
                </Field>
                {trackingError && <FieldError className="col-span-2">{trackingError}</FieldError>}
              </div>
            )}
            {target && (
              <Field>
                <FieldLabel htmlFor="note">Note for the timeline (optional)</FieldLabel>
                <Textarea id="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Visible to the customer" />
              </Field>
            )}
            <Button className="w-full" disabled={!target || saving} onClick={updateStatus}>
              {saving && <Spinner data-icon="inline-start" />}
              {target ? `Mark as ${orderStatusLabel[target].toLowerCase()}` : "Update status"}
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {status === "delivered" ? "Delivered. Nothing left to do." : "This order is closed; it can't change status."}
          </p>
        )}
      </Card>

      <Card title="Payment">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Charged</dt>
            <dd className="tabular-nums">{formatPrice(order.totalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Refunded</dt>
            <dd className="tabular-nums">{refunded ? `−${formatPrice(refunded)}` : "—"}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2 font-medium">
            <dt>Net</dt>
            <dd className="tabular-nums">{formatPrice(order.totalCents - refunded)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">
          {order.stripePaymentIntentId
            ? "Paid by card through Stripe (test mode)"
            : order.paidAt
              ? "Simulated test payment · no card was charged"
              : "Not paid yet"}
        </p>
        {canRefund(status) && refundable > 0 && (
          <RefundDialog
            orderId={order.id}
            orderNumber={order.orderNumber}
            refundableCents={refundable}
            viaStripe={!!order.stripePaymentIntentId}
            onRefunded={(cents) => {
              setRefunded((r) => r + cents)
              setStatus(cents === refundable ? "refunded" : "partially_refunded")
            }}
          />
        )}
      </Card>
    </div>
  )
}

function RefundDialog({
  orderId,
  orderNumber,
  refundableCents,
  viaStripe,
  onRefunded,
}: {
  orderId: string
  orderNumber: string
  refundableCents: number
  /** The order was paid by card through Stripe, so the refund goes back to that card. */
  viaStripe: boolean
  onRefunded: (cents: number) => void
}) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<"full" | "partial">("full")
  const [amount, setAmount] = useState("")
  const [reason, setReason] = useState("requested_by_customer")
  const [restock, setRestock] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const cents = kind === "full" ? refundableCents : parseAmount(amount)

  async function refund() {
    if (kind === "partial" && (!Number.isFinite(cents) || cents <= 0 || cents > refundableCents)) {
      setError(`Enter an amount up to ${formatPrice(refundableCents)}`)
      return
    }
    setBusy(true)
    const result = await refundOrder({ orderId, amountCents: cents, reason, restock: kind === "full" && restock }).catch(() => null)
    setBusy(false)
    if (!result?.ok) {
      setError(result?.error ?? "Couldn't record the refund. Try again.")
      return
    }
    setOpen(false)
    onRefunded(cents)
    toast.success(`Refunded ${formatPrice(cents)} on ${orderNumber}`, {
      description: kind === "full" && restock ? "Items are back in stock and the customer was emailed." : "The customer was emailed.",
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) {
          setKind("full")
          setAmount("")
          setError("")
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="mt-4 w-full">
          <RotateCcwIcon data-icon="inline-start" />
          Issue refund
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Refund {orderNumber}</DialogTitle>
          <DialogDescription>
            {viaStripe
              ? "The money goes back to the customer's card through Stripe (test mode, so no real money moves), the refund is recorded on the order and the customer is emailed."
              : "This order was paid with a simulated test payment, so the refund is only recorded on the order and the customer is emailed."}{" "}
            Up to {formatPrice(refundableCents)} can be refunded.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <RadioGroup value={kind} onValueChange={(v) => (setKind(v as "full" | "partial"), setError(""))} className="gap-3">
            <Label htmlFor="refund-full" className="flex items-center gap-3 rounded-xl border border-border p-3 font-normal has-data-[state=checked]:border-ring">
              <RadioGroupItem id="refund-full" value="full" />
              <span className="flex-1">Full refund</span>
              <span className="font-medium tabular-nums">{formatPrice(refundableCents)}</span>
            </Label>
            <Label htmlFor="refund-partial" className="flex items-center gap-3 rounded-xl border border-border p-3 font-normal has-data-[state=checked]:border-ring">
              <RadioGroupItem id="refund-partial" value="partial" />
              <span className="flex-1">Partial refund</span>
            </Label>
          </RadioGroup>
          {kind === "partial" && (
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="refund-amount">Amount</FieldLabel>
              <InputGroup className="h-10">
                <InputGroupAddon>
                  <InputGroupText>Rs.</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="refund-amount"
                  inputMode="decimal"
                  autoFocus
                  value={amount}
                  onChange={(e) => (setAmount(e.target.value), setError(""))}
                  placeholder="e.g. 2500"
                  aria-invalid={!!error}
                />
              </InputGroup>
              {error && <FieldError>{error}</FieldError>}
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="refund-reason">Reason</FieldLabel>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger id="refund-reason" className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="requested_by_customer">Requested by customer</SelectItem>
                <SelectItem value="duplicate">Duplicate charge</SelectItem>
                <SelectItem value="fraudulent">Fraudulent</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {kind === "full" ? (
            <Label className="flex items-start gap-3 font-normal">
              <Checkbox checked={restock} onCheckedChange={(v) => setRestock(v === true)} className="mt-0.5" />
              <span>
                Put the items back in stock
                <span className="block text-xs text-muted-foreground">Leave unticked if they won&apos;t be resold.</span>
              </span>
            </Label>
          ) : (
            <p className="text-xs text-muted-foreground">
              Partial refunds don&apos;t change stock. If an item came back, count it in on the Inventory page.
            </p>
          )}
          {error && kind === "full" && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={refund} disabled={busy}>
            {busy && <Spinner data-icon="inline-start" />}
            Refund {kind === "full" || cents > 0 ? formatPrice(kind === "full" ? refundableCents : cents) : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
