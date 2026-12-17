import { SearchIcon, SearchXIcon, SparklesIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { CatalogSkeleton } from "@/components/catalog/catalog-results"
import { ProductRow } from "@/components/home/product-row"
import { ProductCard } from "@/components/store/product-card"
import { Breadcrumbs } from "@/components/store/page-header"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { getBestSellers, searchProducts } from "@/server/queries/catalog"

export const metadata: Metadata = { title: "Search", robots: { index: false } }

const suggestions = ["earbuds", "power bank", "iphone 16 case", "usb-c", "smartwatch", "ring light"]

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="container-page pt-8 pb-24 sm:pt-10">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Search" }]} />
      <Suspense fallback={<CatalogSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const raw = (await searchParams).q
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? ""
  const { items, correctedQuery } = q ? await searchProducts(q) : { items: [], correctedQuery: undefined }

  return (
    <>
      <div className="mt-6 max-w-2xl space-y-5">
        <h1 className="text-4xl text-balance sm:text-5xl">
          {q ? (
            <>
              Results for <span className="text-brand italic">&ldquo;{correctedQuery ?? q}&rdquo;</span>
            </>
          ) : (
            "Search the store"
          )}
        </h1>
        {/* A plain GET form: works before JavaScript loads. */}
        <form action="/search" role="search" className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search phones, cases, chargers…"
              aria-label="Search products"
              className="h-11 bg-card pl-10"
            />
          </div>
          <Button type="submit" size="lg" className="h-11 px-6">
            Search
          </Button>
        </form>
        {correctedQuery && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <SparklesIcon className="size-4 text-brand" />
            Showing results for <strong className="text-foreground">{correctedQuery}</strong>. No exact matches for
            &ldquo;{q}&rdquo;.
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          {q ? `${items.length} ${items.length === 1 ? "product" : "products"}` : "Popular:"}{" "}
          {!q &&
            suggestions.map((s) => (
              <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="mr-3 underline-offset-4 hover:text-brand hover:underline">
                {s}
              </Link>
            ))}
        </p>
      </div>

      {q && items.length > 0 && (
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p, i) => (
            <li key={p.id} className="flex">
              <ProductCard product={p} priority={i < 4} className="flex-1" />
            </li>
          ))}
        </ul>
      )}

      {q && items.length === 0 && <NoResults q={q} />}
    </>
  )
}

async function NoResults({ q }: { q: string }) {
  const popular = await getBestSellers(4)
  return (
    <>
      <Empty className="mt-10 rounded-2xl border border-dashed border-border py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle className="font-heading text-2xl font-normal">Nothing found for &ldquo;{q}&rdquo;</EmptyTitle>
          <EmptyDescription>
            Check the spelling, try a more general word, or try one of these:{" "}
            {suggestions.slice(0, 4).map((s, i) => (
              <span key={s}>
                {i > 0 && ", "}
                <Link href={`/search?q=${encodeURIComponent(s)}`}>{s}</Link>
              </span>
            ))}
            .
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
      <ProductRow eyebrow="Popular right now" title="You might like" products={popular} className="pt-16" />
    </>
  )
}
