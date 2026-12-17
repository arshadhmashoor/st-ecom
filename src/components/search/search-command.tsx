"use client"

import { ArrowRightIcon, LayoutGridIcon, SearchIcon, TrendingUpIcon } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { categoryTree } from "@/config/categories"
import { formatPrice } from "@/lib/money"
import type { SearchIndexEntry } from "@/server/queries/catalog"

const popular = ["Wireless earbuds", "Power bank", "iPhone 16 case", "USB-C charger", "Smartwatch"]

/**
 * Instant search in the header: a command palette over a small product index. Pressing Enter (or
 * "Search for …") opens the full results page, which also handles typos.
 */
export function SearchCommand({ index }: { index: SearchIndexEntry[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable]")
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const q = query.trim().toLowerCase()
  const products = useMemo(() => {
    if (!q) return []
    const tokens = q.split(/\s+/)
    return index
      .map((p) => {
        const hay = `${p.name.toLowerCase()} ${p.keywords}`
        if (!tokens.every((t) => hay.includes(t))) return null
        const name = p.name.toLowerCase()
        const score = (name.startsWith(q) ? 3 : 0) + (name.includes(q) ? 2 : 0) + tokens.filter((t) => name.includes(t)).length
        return { p, score }
      })
      .filter((x): x is { p: SearchIndexEntry; score: number } => x !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.p)
  }, [index, q])

  const categories = useMemo(() => {
    if (!q) return []
    return categoryTree
      .flatMap((d) => [
        { slug: d.slug, name: d.name, parent: undefined as string | undefined },
        ...d.children.map((c) => ({ slug: c.slug, name: c.name, parent: d.name })),
      ])
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 4)
  }, [q])

  function go(href: string) {
    setOpen(false)
    setQuery("")
    router.push(href)
  }

  const searchAll = () => q && go(`/search?q=${encodeURIComponent(query.trim())}`)

  return (
    <>
      <Button variant="ghost" size="icon" className="hover:text-brand lg:hidden" aria-label="Search" onClick={() => setOpen(true)}>
        <SearchIcon className="size-4.5" />
      </Button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-9 w-60 items-center gap-2 rounded-full border border-border bg-white/5 px-3.5 text-sm text-muted-foreground transition-colors hover:border-brand/50 hover:text-foreground lg:flex xl:w-72"
      >
        <SearchIcon className="size-4" />
        <span className="flex-1 text-left">Search products…</span>
        <Kbd className="bg-white/10 text-muted-foreground">/</Kbd>
      </button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search the store"
        description="Search products and departments"
        className="sm:max-w-xl"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search phones, cases, chargers…"
            value={query}
            onValueChange={setQuery}
            onKeyDown={(e) => {
              // Enter with nothing highlighted runs a full search.
              if (e.key === "Enter" && products.length === 0 && categories.length === 0) searchAll()
            }}
          />
          <CommandList className="max-h-[min(60vh,28rem)]">
            {q ? (
              <>
                <CommandEmpty>No quick matches. Press Enter to search everything.</CommandEmpty>
                {products.length > 0 && (
                  <CommandGroup heading="Products">
                    {products.map((p) => (
                      <CommandItem key={p.slug} value={`product-${p.slug}`} onSelect={() => go(`/products/${p.slug}`)} className="gap-3 py-2">
                        <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-secondary">
                          <Image src={p.image} alt="" fill sizes="44px" className="object-cover" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{p.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {p.brand} · {p.category}
                          </span>
                        </span>
                        <span className="text-sm font-medium">{formatPrice(p.priceCents)}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {categories.length > 0 && (
                  <CommandGroup heading="Departments">
                    {categories.map((c) => (
                      <CommandItem key={c.slug} value={`category-${c.slug}`} onSelect={() => go(`/category/${c.slug}`)}>
                        <LayoutGridIcon />
                        {c.name}
                        {c.parent && <span className="text-xs text-muted-foreground">in {c.parent}</span>}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                <CommandGroup>
                  <CommandItem value="search-all" onSelect={searchAll}>
                    <SearchIcon />
                    Search for &ldquo;{query.trim()}&rdquo;
                    <ArrowRightIcon className="ml-auto" />
                  </CommandItem>
                </CommandGroup>
              </>
            ) : (
              <>
                <CommandGroup heading="Popular searches">
                  {popular.map((term) => (
                    <CommandItem key={term} value={`popular-${term}`} onSelect={() => go(`/search?q=${encodeURIComponent(term)}`)}>
                      <TrendingUpIcon />
                      {term}
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandGroup heading="Departments">
                  {categoryTree.map((d) => (
                    <CommandItem key={d.slug} value={`dept-${d.slug}`} onSelect={() => go(`/category/${d.slug}`)}>
                      <LayoutGridIcon />
                      {d.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
