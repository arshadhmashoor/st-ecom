"use client"

import { SlidersHorizontalIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { FilterPanel, type FilterPanelProps } from "@/components/catalog/filter-panel"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { activeFilterCount, filtersToQuery, sortOptions, type SortValue } from "@/lib/filters"

/** Result count, the sort menu, and (below lg) a button that opens the filters in a sheet. */
export function CatalogToolbar({ total, ...panel }: FilterPanelProps & { total: number }) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  const count = activeFilterCount(panel.filters)

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total} {total === 1 ? "product" : "products"}
      </p>
      <div className="flex items-center gap-2">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="h-9 lg:hidden">
              <SlidersHorizontalIcon data-icon="inline-start" />
              Filters{count > 0 && ` (${count})`}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[88vw] max-w-sm overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="font-heading text-2xl font-normal">Filter products</SheetTitle>
              <SheetDescription>{total} matching products</SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-8">
              <FilterPanel {...panel} onNavigate={() => setOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>

        <Select
          value={panel.filters.sort}
          onValueChange={(sort) =>
            startTransition(() =>
              router.push(
                `${panel.basePath}${filtersToQuery({ ...panel.filters, sort: sort as SortValue, page: 1 }, panel.extra)}`,
                { scroll: false }
              )
            )
          }
        >
          <SelectTrigger className="h-9 w-44" aria-label="Sort products">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {sortOptions.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
