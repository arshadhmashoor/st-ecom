import { SearchXIcon, XIcon } from "lucide-react"
import Link from "next/link"

import { CatalogToolbar } from "@/components/catalog/catalog-toolbar"
import { FilterPanel } from "@/components/catalog/filter-panel"
import { ProductCard } from "@/components/store/product-card"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { filtersToQuery, parseFilters, type ProductFilters, type RawSearchParams } from "@/lib/filters"
import { listProducts } from "@/server/queries/catalog"

/**
 * Filterable, sortable, paginated product grid. Reads the URL's search params, so it must render
 * inside a <Suspense> boundary (Cache Components treats search params as request-time data).
 */
export async function CatalogResults({
  searchParams,
  basePath,
  category,
}: {
  searchParams: Promise<RawSearchParams>
  basePath: string
  category?: string
}) {
  const filters = parseFilters(await searchParams, category)
  const result = await listProducts(filters)
  const panel = { basePath, filters, facets: result.facets, priceBounds: result.priceBounds }
  const query = filtersToQuery(filters)
  const href = (next: Partial<ProductFilters>) => `${basePath}${filtersToQuery({ ...filters, page: 1, ...next })}`

  const chips = [
    ...filters.brands.map((b) => ({ label: b, href: href({ brands: filters.brands.filter((x) => x !== b) }) })),
    ...filters.colors.map((c) => ({ label: c, href: href({ colors: filters.colors.filter((x) => x !== c) }) })),
    ...filters.devices.map((d) => ({ label: d, href: href({ devices: filters.devices.filter((x) => x !== d) }) })),
    ...(filters.minPrice || filters.maxPrice
      ? [
          {
            label: filters.maxPrice
              ? `$${filters.minPrice ?? 0} – $${filters.maxPrice}`
              : `$${filters.minPrice} & up`,
            href: href({ minPrice: undefined, maxPrice: undefined }),
          },
        ]
      : []),
    ...(filters.minRating ? [{ label: `${filters.minRating}★ & up`, href: href({ minRating: undefined }) }] : []),
    ...(filters.inStock ? [{ label: "In stock", href: href({ inStock: false }) }] : []),
  ]

  return (
    <div className="grid gap-10 lg:grid-cols-[15rem_1fr] xl:gap-14">
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="sticky top-36">
          <FilterPanel key={query} {...panel} />
        </div>
      </aside>

      <div className="min-w-0 space-y-6">
        <CatalogToolbar key={query} total={result.total} {...panel} />

        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Active filters">
            {chips.map((c) => (
              <li key={c.label}>
                <Link
                  href={c.href}
                  scroll={false}
                  className="flex items-center gap-1.5 rounded-full bg-secondary py-1 pr-2 pl-3 text-xs font-medium transition-colors hover:bg-accent"
                >
                  {c.label}
                  <XIcon className="size-3.5" aria-label="Remove filter" />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {result.items.length === 0 ? (
          <Empty className="rounded-2xl border border-dashed border-border py-16">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchXIcon />
              </EmptyMedia>
              <EmptyTitle className="font-heading text-2xl font-normal">No products match</EmptyTitle>
              <EmptyDescription>Try removing a filter or two, or browse the whole store.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <div className="flex gap-2">
                {chips.length > 0 && (
                  <Button variant="outline" asChild>
                    <Link href={basePath}>Clear filters</Link>
                  </Button>
                )}
                <Button asChild>
                  <Link href="/shop">Shop all</Link>
                </Button>
              </div>
            </EmptyContent>
          </Empty>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
            {result.items.map((p, i) => (
              <li key={p.id} className="flex">
                <ProductCard product={p} priority={i < 3} className="flex-1" />
              </li>
            ))}
          </ul>
        )}

        {result.pageCount > 1 && (
          <Pagination className="pt-6">
            <PaginationContent>
              {result.page > 1 && (
                <PaginationItem>
                  <PaginationPrevious href={`${basePath}${filtersToQuery({ ...filters, page: result.page - 1 })}`} />
                </PaginationItem>
              )}
              {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((n) => (
                <PaginationItem key={n}>
                  <PaginationLink href={`${basePath}${filtersToQuery({ ...filters, page: n })}`} isActive={n === result.page}>
                    {n}
                  </PaginationLink>
                </PaginationItem>
              ))}
              {result.page < result.pageCount && (
                <PaginationItem>
                  <PaginationNext href={`${basePath}${filtersToQuery({ ...filters, page: result.page + 1 })}`} />
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </div>
  )
}

export function CatalogSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-[15rem_1fr] xl:gap-14" aria-busy="true" aria-label="Loading products">
      <div className="hidden space-y-4 lg:block">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-lg bg-secondary" />
        ))}
      </div>
      <div className="space-y-6">
        <div className="h-9 animate-pulse rounded-lg bg-secondary" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-square animate-pulse rounded-2xl bg-secondary" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-secondary" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-secondary" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
