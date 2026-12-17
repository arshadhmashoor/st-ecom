"use client"

import { MinusIcon, PlusIcon, SearchIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { StockLevel } from "@/components/admin/status-badges"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatPrice } from "@/lib/money"
import { LOW_STOCK_THRESHOLD } from "@/lib/product"
import { Spinner } from "@/components/ui/spinner"
import { setVariantStock } from "@/server/actions/admin-orders"
import type { InventoryRow } from "@/server/queries/admin"

export type InventoryFilter = "all" | "low" | "out"
const PAGE = 15

function Adjuster({ row, stock, onSave }: { row: InventoryRow; stock: number; onSave: (n: number) => void }) {
  const [draft, setDraft] = useState(String(stock))
  const [saving, setSaving] = useState(false)
  const value = Number(draft)
  const valid = /^\d+$/.test(draft) && value <= 9999
  const changed = valid && value !== stock

  return (
    <form
      className="flex items-center justify-end gap-1.5"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!changed || saving) return
        setSaving(true)
        const result = await setVariantStock({ variantId: row.variantId, stock: value }).catch(() => null)
        setSaving(false)
        if (!result?.ok) {
          toast.error(`Couldn't update ${row.sku}`, { description: result?.error ?? "Check your connection and try again." })
          return
        }
        onSave(value)
        const delta = value - stock
        toast.success(`${row.sku}: ${stock} → ${value}`, {
          description: `Logged as a manual adjustment (${delta > 0 ? "+" : ""}${delta}).`,
        })
      }}
    >
      <div className="flex items-center rounded-lg border border-input">
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`One less ${row.sku}`} onClick={() => setDraft(String(Math.max(0, (valid ? value : stock) - 1)))}>
          <MinusIcon />
        </Button>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ""))}
          inputMode="numeric"
          aria-label={`Stock for ${row.productName}, ${row.variantName}`}
          className="h-7 w-12 bg-transparent text-center text-sm tabular-nums outline-none"
        />
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`One more ${row.sku}`} onClick={() => setDraft(String((valid ? value : stock) + 1))}>
          <PlusIcon />
        </Button>
      </div>
      <Button type="submit" size="sm" variant={changed ? "default" : "ghost"} disabled={!changed || saving} className="w-14">
        {saving ? <Spinner /> : "Save"}
      </Button>
    </form>
  )
}

export function InventoryTable({ rows, initialFilter }: { rows: InventoryRow[]; initialFilter: InventoryFilter }) {
  const [stock, setStock] = useState<Record<string, number>>(() => Object.fromEntries(rows.map((r) => [r.variantId, r.stock])))
  const [filter, setFilter] = useState<InventoryFilter>(initialFilter)
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(0)

  const counts = useMemo(() => {
    const values = Object.values(stock)
    return {
      all: values.length,
      low: values.filter((n) => n > 0 && n <= LOW_STOCK_THRESHOLD).length,
      out: values.filter((n) => n === 0).length,
    }
  }, [stock])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows
      .filter((r) => {
        const n = stock[r.variantId]
        if (filter === "low" && !(n > 0 && n <= LOW_STOCK_THRESHOLD)) return false
        if (filter === "out" && n !== 0) return false
        return !q || `${r.productName} ${r.variantName} ${r.sku}`.toLowerCase().includes(q)
      })
      .sort((a, b) => (filter === "all" ? 0 : stock[a.variantId] - stock[b.variantId]))
  }, [rows, stock, filter, query])

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE))
  const current = Math.min(page, pageCount - 1)
  const slice = visible.slice(current * PAGE, (current + 1) * PAGE)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(v) => (setFilter(v as InventoryFilter), setPage(0))}>
          <TabsList>
            <TabsTrigger value="all">
              All <span className="text-muted-foreground tabular-nums">{counts.all}</span>
            </TabsTrigger>
            <TabsTrigger value="low">
              Running low <span className="text-muted-foreground tabular-nums">{counts.low}</span>
            </TabsTrigger>
            <TabsTrigger value="out">
              Sold out <span className="text-muted-foreground tabular-nums">{counts.out}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <InputGroup className="h-10 sm:max-w-xs">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => (setQuery(e.target.value), setPage(0))}
            placeholder="Product, variant or SKU"
            aria-label="Search inventory"
          />
        </InputGroup>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Variant</TableHead>
              <TableHead className="hidden md:table-cell">SKU</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Price</TableHead>
              <TableHead className="text-right">In stock</TableHead>
              <TableHead className="text-right">Adjust</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {slice.map((r) => (
              <TableRow key={r.variantId}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Image src={r.image} alt="" width={40} height={40} className="size-10 shrink-0 rounded-lg bg-muted object-cover" />
                    <div className="min-w-0">
                      <Link href={`/admin/products/${r.productId}`} className="block max-w-64 truncate text-sm font-medium hover:underline">
                        {r.productName}
                      </Link>
                      <p className="max-w-64 truncate text-xs text-muted-foreground">{r.variantName}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden font-mono text-xs text-muted-foreground md:table-cell">{r.sku}</TableCell>
                <TableCell className="hidden text-right text-sm tabular-nums sm:table-cell">{formatPrice(r.priceCents)}</TableCell>
                <TableCell className="text-right">
                  <StockLevel stock={stock[r.variantId]} />
                </TableCell>
                <TableCell>
                  <Adjuster
                    key={stock[r.variantId]}
                    row={r}
                    stock={stock[r.variantId]}
                    onSave={(n) => setStock((s) => ({ ...s, [r.variantId]: n }))}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {visible.length === 0 && (
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyTitle>{filter === "all" ? "No variants match" : "All clear"}</EmptyTitle>
              <EmptyDescription>{filter === "all" ? "Try a different search." : "Nothing here needs restocking."}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>
          {visible.length} {visible.length === 1 ? "variant" : "variants"}
          {pageCount > 1 && ` · page ${current + 1} of ${pageCount}`}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={current >= pageCount - 1} onClick={() => setPage(current + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
