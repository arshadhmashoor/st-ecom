"use client"

import { PercentIcon } from "lucide-react"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { formatDateTime } from "@/lib/format"
import { formatPrice } from "@/lib/money"
import { formatTaxRate, MAX_TAX_BPS, orderTotals, type TaxSettings } from "@/lib/pricing"
import { saveTaxSettings } from "@/server/actions/admin-settings"

const RATE = /^\d{1,2}(\.\d{1,2})?$/
const toBps = (rate: string) => Math.round(Number(rate) * 100)
const toRate = (bps: number) => (bps ? String(bps / 100) : "")

/** Turns tax on or off and sets the rate charged on items plus shipping at checkout. */
export function TaxSettingsForm({ initial }: { initial: TaxSettings & { updatedAt?: string } }) {
  const [saved, setSaved] = useState<TaxSettings>(initial)
  const [updatedAt, setUpdatedAt] = useState(initial.updatedAt)
  const [enabled, setEnabled] = useState(initial.enabled)
  const [rate, setRate] = useState(toRate(initial.rateBps))
  const [saving, setSaving] = useState(false)

  const bps = toBps(rate)
  const error = !enabled
    ? ""
    : !rate.trim()
      ? "Enter the tax rate."
      : !RATE.test(rate.trim())
        ? "Use a percentage like 7.5, with up to two decimals."
        : bps === 0
          ? "Enter a rate above 0%."
          : bps > MAX_TAX_BPS
            ? `The rate can be at most ${MAX_TAX_BPS / 100}%.`
            : ""
  const changed = enabled !== saved.enabled || (enabled && bps !== saved.rateBps)
  const example = orderTotals(5_000_000, "express", { enabled: true, rateBps: bps })

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (error || !changed) return
    setSaving(true)
    try {
      const res = await saveTaxSettings({ enabled, rate: rate.trim() || "0" })
      if (!res.ok) return void toast.error("Couldn't save the tax setting", { description: res.error })
      setSaved(res.data)
      setUpdatedAt(new Date().toISOString())
      toast.success(res.data.enabled ? `Tax on: ${formatTaxRate(res.data.rateBps)}` : "Tax off", {
        description: res.data.enabled
          ? "New orders are charged tax on items plus shipping."
          : "Customers pay product prices plus shipping only.",
      })
    } catch {
      toast.error("Couldn't reach the server", { description: "Check your connection and try again." })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-6 rounded-2xl border border-border bg-card p-6 md:grid-cols-[16rem_1fr] md:gap-10"
    >
      <div className="space-y-1.5">
        <h2 className="font-sans text-base font-semibold">Tax</h2>
        <p className="text-sm text-muted-foreground">
          Off by default: customers pay the product prices plus shipping. Turn it on to add a percentage at checkout.
        </p>
      </div>

      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border p-4">
          <label htmlFor="tax-enabled" className="text-sm">
            <span className="font-medium">Charge tax at checkout</span>
            <span className="block text-xs text-muted-foreground">
              Calculated on the order total: items plus shipping.
            </span>
          </label>
          <Switch id="tax-enabled" checked={enabled} onCheckedChange={setEnabled} />
        </div>

        <Field data-invalid={!!error} data-disabled={!enabled}>
          <FieldLabel htmlFor="tax-rate">Tax rate</FieldLabel>
          <InputGroup className="h-10 max-w-48">
            <InputGroupInput
              id="tax-rate"
              inputMode="decimal"
              placeholder="e.g. 18"
              value={rate}
              disabled={!enabled}
              aria-invalid={!!error}
              onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ""))}
              className="tabular-nums"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>
                <PercentIcon />
              </InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          {error ? (
            <FieldError>{error}</FieldError>
          ) : enabled ? (
            <FieldDescription>
              Example: a {formatPrice(5_000_000)} order with {formatPrice(example.shippingCents)} express shipping pays{" "}
              {formatPrice(example.taxCents)} tax, {formatPrice(example.totalCents)} in total.
            </FieldDescription>
          ) : (
            <FieldDescription>
              {saved.rateBps ? `${formatTaxRate(saved.rateBps)} is kept for when you turn tax back on.` : "Set a rate after turning tax on."}
            </FieldDescription>
          )}
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <p className="text-xs text-muted-foreground">
            Now: {saved.enabled ? `${formatTaxRate(saved.rateBps)} on items plus shipping` : "no tax"}
            {updatedAt && ` · changed ${formatDateTime(updatedAt)}`}. Orders already placed keep the tax they were charged.
          </p>
          <Button type="submit" disabled={!changed || !!error || saving}>
            {saving && <Spinner data-icon="inline-start" />}
            Save
          </Button>
        </div>
      </div>
    </form>
  )
}
