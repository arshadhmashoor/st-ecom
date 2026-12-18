"use client"

import { CheckIcon, StarIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { activeFilterCount, filtersToQuery, type ProductFilters } from "@/lib/filters"
import { cn } from "@/lib/utils"
import type { Facet } from "@/server/queries/catalog"

export type FilterPanelProps = {
  basePath: string
  filters: ProductFilters
  facets: { brands: Facet[]; colors: Facet[]; devices: Facet[]; subcategories: Facet[] }
  priceBounds: { min: number; max: number }
  /** Params to keep when filters change, e.g. the search query. */
  extra?: Record<string, string | undefined>
  onNavigate?: () => void
}

/** In rupees, matching the minPrice/maxPrice URL filters. */
const priceRanges = [
  { label: "Under Rs. 10,000", min: undefined, max: 10_000 },
  { label: "Rs. 10,000 – 25,000", min: 10_000, max: 25_000 },
  { label: "Rs. 25,000 – 50,000", min: 25_000, max: 50_000 },
  { label: "Rs. 50,000 – 150,000", min: 50_000, max: 150_000 },
  { label: "Rs. 150,000 & up", min: 150_000, max: undefined },
]

export function FilterPanel({ basePath, filters, facets, priceBounds, extra, onNavigate }: FilterPanelProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [min, setMin] = useState(filters.minPrice?.toString() ?? "")
  const [max, setMax] = useState(filters.maxPrice?.toString() ?? "")

  function apply(next: Partial<ProductFilters>) {
    const merged = { ...filters, ...next, page: 1 }
    startTransition(() => router.push(`${basePath}${filtersToQuery(merged, extra)}`, { scroll: false }))
    onNavigate?.()
  }

  const toggle = (key: "brands" | "colors" | "devices", value: string) =>
    apply({ [key]: filters[key].includes(value) ? filters[key].filter((v) => v !== value) : [...filters[key], value] })

  const count = activeFilterCount(filters)

  return (
    <div className="space-y-2">
      <div className="flex h-8 items-center justify-between">
        <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] uppercase">
          Filters {pending && <Spinner className="size-3.5 text-brand" />}
        </p>
        {count > 0 && (
          <Button
            variant="link"
            size="sm"
            className="h-auto px-0 text-muted-foreground"
            onClick={() => {
              setMin("")
              setMax("")
              apply({ brands: [], colors: [], devices: [], minPrice: undefined, maxPrice: undefined, minRating: undefined, inStock: false })
            }}
          >
            Clear all ({count})
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between rounded-xl bg-secondary/70 px-3.5 py-3">
        <Label htmlFor={`${basePath}-stock`} className="text-sm font-normal">
          In stock only
        </Label>
        <Switch id={`${basePath}-stock`} checked={filters.inStock} onCheckedChange={(v) => apply({ inStock: v })} />
      </div>

      <Accordion type="multiple" defaultValue={["category", "price", "brand", "color", "rating"]} className="w-full">
        {facets.subcategories.length > 0 && (
          <AccordionItem value="category">
            <AccordionTrigger className="text-sm">Category</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-1">
                {facets.subcategories.map((c) => (
                  <li key={c.value}>
                    <Link
                      href={`/category/${c.value}`}
                      onClick={onNavigate}
                      className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-secondary hover:text-brand"
                    >
                      {c.label}
                      <span className="text-xs text-muted-foreground">{c.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        )}

        <AccordionItem value="price">
          <AccordionTrigger className="text-sm">Price</AccordionTrigger>
          <AccordionContent className="space-y-3">
            <ul className="space-y-1">
              {priceRanges
                .filter((r) => (r.min ?? 0) < priceBounds.max && (r.max ?? Infinity) > priceBounds.min)
                .map((r) => {
                  const active = filters.minPrice === r.min && filters.maxPrice === r.max
                  return (
                    <li key={r.label}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setMin(r.min?.toString() ?? "")
                          setMax(r.max?.toString() ?? "")
                          apply(active ? { minPrice: undefined, maxPrice: undefined } : { minPrice: r.min, maxPrice: r.max })
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-secondary",
                          active && "font-medium text-brand"
                        )}
                      >
                        {r.label}
                        {active && <CheckIcon className="size-4" />}
                      </button>
                    </li>
                  )
                })}
            </ul>
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                apply({ minPrice: Number(min) || undefined, maxPrice: Number(max) || undefined })
              }}
            >
              <div className="grid flex-1 gap-1">
                <Label htmlFor={`${basePath}-min`} className="text-xs text-muted-foreground">Min (Rs.)</Label>
                <Input id={`${basePath}-min`} inputMode="numeric" placeholder={String(priceBounds.min)} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
              </div>
              <div className="grid flex-1 gap-1">
                <Label htmlFor={`${basePath}-max`} className="text-xs text-muted-foreground">Max (Rs.)</Label>
                <Input id={`${basePath}-max`} inputMode="numeric" placeholder={String(priceBounds.max)} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
              </div>
              <Button type="submit" variant="outline">Go</Button>
            </form>
          </AccordionContent>
        </AccordionItem>

        {facets.brands.length > 1 && (
          <AccordionItem value="brand">
            <AccordionTrigger className="text-sm">Brand</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-2.5">
                {facets.brands.map((b) => {
                  const id = `${basePath}-brand-${b.value}`
                  return (
                    <li key={b.value} className="flex items-center gap-2.5">
                      <Checkbox id={id} checked={filters.brands.includes(b.value)} onCheckedChange={() => toggle("brands", b.value)} />
                      <Label htmlFor={id} className="flex-1 font-normal">{b.label}</Label>
                      <span className="text-xs text-muted-foreground">{b.count}</span>
                    </li>
                  )
                })}
              </ul>
            </AccordionContent>
          </AccordionItem>
        )}

        {facets.colors.length > 0 && (
          <AccordionItem value="color">
            <AccordionTrigger className="text-sm">Colour</AccordionTrigger>
            <AccordionContent>
              <ul className="flex flex-wrap gap-2">
                {facets.colors.map((c) => {
                  const active = filters.colors.includes(c.value)
                  return (
                    <li key={c.value}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggle("colors", c.value)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-full border border-border bg-card py-1 pr-2.5 pl-1 text-xs transition-colors hover:border-foreground/40",
                          active && "border-foreground bg-secondary"
                        )}
                      >
                        <span className="size-4 rounded-full ring-1 ring-foreground/15" style={{ backgroundColor: c.hex }} />
                        {c.label}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </AccordionContent>
          </AccordionItem>
        )}

        <AccordionItem value="rating">
          <AccordionTrigger className="text-sm">Customer rating</AccordionTrigger>
          <AccordionContent>
            <ul className="space-y-1">
              {[4.5, 4].map((r) => {
                const active = filters.minRating === r
                return (
                  <li key={r}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => apply({ minRating: active ? undefined : r })}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-secondary",
                        active && "font-medium text-brand"
                      )}
                    >
                      <StarIcon className="size-4 fill-brand text-brand" />
                      {r} & up
                      {active && <CheckIcon className="ml-auto size-4" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </AccordionContent>
        </AccordionItem>

        {facets.devices.length > 0 && (
          <AccordionItem value="device">
            <AccordionTrigger className="text-sm">Works with</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-2.5">
                {facets.devices.map((d) => {
                  const id = `${basePath}-device-${d.value}`
                  return (
                    <li key={d.value} className="flex items-center gap-2.5">
                      <Checkbox id={id} checked={filters.devices.includes(d.value)} onCheckedChange={() => toggle("devices", d.value)} />
                      <Label htmlFor={id} className="flex-1 font-normal">{d.label}</Label>
                      <span className="text-xs text-muted-foreground">{d.count}</span>
                    </li>
                  )
                })}
              </ul>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>
    </div>
  )
}
