import "server-only"

import { categoryTree } from "@/config/categories"
import { categoryName, findCategory } from "@/lib/categories"
import { products } from "@/lib/mock/products"
import { MOCK_NOW } from "@/lib/mock/random"
import { reviews } from "@/lib/mock/reviews"
import { minPrice, productColors, toSummary, totalStock } from "@/lib/product"
import type { ProductFilters, SortValue } from "@/lib/filters"
import type { Product, ProductSummary, Review } from "@/lib/types"

/**
 * Catalog reads. They run against the hard-coded demo data for now; in Milestone 2 the bodies become
 * Drizzle queries (Postgres full-text search + pg_trgm) and the signatures stay the same.
 */

const activeProducts = () => products.filter((p) => p.status === "active")
const summarize = (list: Product[]) => list.map((p) => toSummary(p, MOCK_NOW))

export const PAGE_SIZE = 12

export type Facet = { value: string; label: string; count: number; hex?: string }

export type ProductListResult = {
  items: ProductSummary[]
  total: number
  page: number
  pageCount: number
  facets: { brands: Facet[]; colors: Facet[]; devices: Facet[]; subcategories: Facet[] }
  priceBounds: { min: number; max: number }
}

function inCategory(p: Product, slug?: string) {
  if (!slug) return true
  return p.department === slug || p.categorySlug === slug
}

function count(values: string[], extra?: (v: string) => Partial<Facet>): Facet[] {
  const map = new Map<string, number>()
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1)
  return [...map]
    .map(([value, n]) => ({ value, label: value, count: n, ...extra?.(value) }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

function sortProducts(list: Product[], sort: SortValue): Product[] {
  const sorted = [...list]
  switch (sort) {
    case "newest":
      return sorted.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    case "price-asc":
      return sorted.sort((a, b) => minPrice(a) - minPrice(b))
    case "price-desc":
      return sorted.sort((a, b) => minPrice(b) - minPrice(a))
    case "rating":
      return sorted.sort((a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount)
    default:
      // Featured first, then by popularity.
      return sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.ratingCount - a.ratingCount)
  }
}

export async function listProducts(filters: ProductFilters, pool?: Product[]): Promise<ProductListResult> {
  const base = (pool ?? activeProducts()).filter((p) => inCategory(p, filters.category))

  const matches = base.filter((p) => {
    if (filters.brands.length && !filters.brands.includes(p.brand)) return false
    if (filters.colors.length && !productColors(p).some((c) => filters.colors.includes(c.name))) return false
    if (filters.devices.length && !p.compatibleWith.some((d) => filters.devices.includes(d))) return false
    const price = minPrice(p)
    if (filters.minPrice != null && price < filters.minPrice * 100) return false
    if (filters.maxPrice != null && price > filters.maxPrice * 100) return false
    if (filters.minRating != null && p.ratingAvg < filters.minRating) return false
    if (filters.inStock && totalStock(p) === 0) return false
    return true
  })

  const sorted = sortProducts(matches, filters.sort)
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(filters.page, pageCount)
  const prices = base.map(minPrice)
  const match = filters.category ? findCategory(filters.category) : undefined
  const subSource = match && !match.sub ? match.department.children : []

  return {
    items: summarize(sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)),
    total: sorted.length,
    page,
    pageCount,
    facets: {
      brands: count(base.map((p) => p.brand)),
      colors: count(
        base.flatMap((p) => productColors(p).map((c) => c.name)),
        (name) => ({ hex: base.flatMap(productColors).find((c) => c.name === name)?.hex })
      ),
      devices: count(base.flatMap((p) => p.compatibleWith)).slice(0, 12),
      subcategories: subSource
        .map((c) => ({ value: c.slug, label: c.name, count: base.filter((p) => p.categorySlug === c.slug).length }))
        .filter((c) => c.count > 0),
    },
    priceBounds: {
      min: prices.length ? Math.floor(Math.min(...prices) / 100) : 0,
      max: prices.length ? Math.ceil(Math.max(...prices) / 100) : 0,
    },
  }
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  return activeProducts().find((p) => p.slug === slug)
}

export async function getProductSlugs(): Promise<string[]> {
  return activeProducts().map((p) => p.slug)
}

export async function getBestSellers(limit = 4): Promise<ProductSummary[]> {
  return summarize(sortProducts(activeProducts(), "featured").slice(0, limit))
}

export async function getNewArrivals(limit = 4): Promise<ProductSummary[]> {
  return summarize(sortProducts(activeProducts(), "newest").slice(0, limit))
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<ProductSummary[]> {
  const others = activeProducts().filter((p) => p.id !== product.id)
  const sameCategory = others.filter((p) => p.categorySlug === product.categorySlug)
  const sameDepartment = others.filter((p) => p.department === product.department && !sameCategory.includes(p))
  const rest = sortProducts(others.filter((p) => !sameCategory.includes(p) && !sameDepartment.includes(p)), "featured")
  return summarize([...sameCategory, ...sameDepartment, ...rest].slice(0, limit))
}

export async function getProductSummaries(ids?: string[]): Promise<ProductSummary[]> {
  const all = activeProducts()
  return summarize(ids ? all.filter((p) => ids.includes(p.id)) : all)
}

export async function getDepartmentCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {}
  for (const p of activeProducts()) {
    counts[p.department] = (counts[p.department] ?? 0) + 1
    counts[p.categorySlug] = (counts[p.categorySlug] ?? 0) + 1
  }
  return counts
}

/* Reviews */

export async function getProductReviews(productId: string): Promise<Review[]> {
  return reviews.filter((r) => r.productId === productId && r.status === "published")
}

/** Star distribution (5 → 1) consistent with the stored average and count. */
export function ratingBreakdown(avg: number, total: number): { stars: number; count: number }[] {
  // Interpolate between a "good" (4.3) and an "excellent" (4.8) product's distribution.
  const t = Math.min(1, Math.max(0, (avg - 4.3) / 0.5))
  const low = [0.55, 0.3, 0.1, 0.03, 0.02]
  const high = [0.82, 0.13, 0.03, 0.01, 0.01]
  const shares = low.map((l, i) => l + (high[i] - l) * t)
  const counts = shares.map((s) => Math.round(s * total))
  counts[0] += total - counts.reduce((a, b) => a + b, 0)
  return counts.map((c, i) => ({ stars: 5 - i, count: c }))
}

/* Search */

export type SearchIndexEntry = {
  slug: string
  name: string
  brand: string
  image: string
  priceCents: number
  category: string
  keywords: string
}

/** A compact index for the instant-search palette in the header. */
export async function getSearchIndex(): Promise<SearchIndexEntry[]> {
  return activeProducts().map((p) => ({
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    image: p.media[0].url,
    priceCents: minPrice(p),
    category: categoryName(p.categorySlug),
    keywords: [p.brand, ...p.tags, ...p.compatibleWith, categoryName(p.categorySlug)].join(" ").toLowerCase(),
  }))
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, " ")
    .trim()

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return dp[b.length]
}

type Field = { text: string; weight: number }

function fieldsOf(p: Product): Field[] {
  const match = findCategory(p.categorySlug)
  return [
    { text: normalize(p.name), weight: 5 },
    { text: normalize(p.brand), weight: 3 },
    { text: normalize(p.tags.join(" ")), weight: 3 },
    { text: normalize(`${match?.sub?.name ?? ""} ${match?.department.name ?? ""}`), weight: 2.5 },
    { text: normalize(p.compatibleWith.join(" ")), weight: 1.5 },
    { text: normalize(`${p.shortDescription} ${p.description}`), weight: 0.6 },
  ]
}

// Words that typo correction can snap to: names, brands, tags, categories and device names.
const vocabulary = () => {
  const words = new Set<string>()
  for (const p of activeProducts()) {
    for (const f of fieldsOf(p).slice(0, 5)) for (const w of f.text.split(" ")) if (w.length > 2) words.add(w)
  }
  for (const d of categoryTree) {
    for (const w of normalize(`${d.name} ${d.children.map((c) => c.name).join(" ")}`).split(" ")) {
      if (w.length > 2) words.add(w)
    }
  }
  return [...words]
}

/** Snaps a misspelt word to the closest catalog word ("earbudz" → "earbuds"), or returns it as is. */
function correct(token: string, vocab: string[]): string {
  if (token.length < 4 || vocab.includes(token)) return token
  // Words still being typed ("earb") and plurals ("chargers") already match by substring.
  // Only a plural ending counts: "ear" (from "over-ear") must not shield "earbudz" from correction.
  if (vocab.some((w) => w.startsWith(token) || (token.startsWith(w) && /^(s|es)$/.test(token.slice(w.length))))) return token
  // Run-together words: "powerbank" → "power bank".
  for (let i = 3; i <= token.length - 3; i++) {
    if (vocab.includes(token.slice(0, i)) && vocab.includes(token.slice(i))) return `${token.slice(0, i)} ${token.slice(i)}`
  }
  const maxEdits = token.length >= 7 ? 2 : 1
  let best = token
  let bestDistance = maxEdits + 1
  for (const w of vocab) {
    if (Math.abs(w.length - token.length) > maxEdits) continue
    const d = editDistance(token, w)
    if (d < bestDistance) {
      best = w
      bestDistance = d
    }
  }
  return bestDistance <= maxEdits ? best : token
}

export type SearchResult = {
  items: ProductSummary[]
  /** Set when typos were corrected, e.g. "earbudz" → "earbuds". */
  correctedQuery?: string
}

export async function searchProducts(query: string): Promise<SearchResult> {
  const raw = normalize(query).split(" ").filter(Boolean)
  if (raw.length === 0) return { items: [] }

  const vocab = vocabulary()
  const tokens = raw.flatMap((t) => correct(t, vocab).split(" "))
  const corrected = tokens.join(" ") !== raw.join(" ") ? tokens.join(" ") : undefined

  const scoreAll = (requireAll: boolean) =>
    activeProducts()
      .map((p) => {
        const fields = fieldsOf(p)
        let score = 0
        let matched = 0
        for (const t of tokens) {
          const hits = fields.filter((f) => f.text.includes(t))
          if (hits.length) matched++
          score += hits.reduce((s, f) => s + f.weight, 0)
        }
        if (requireAll ? matched < tokens.length : matched === 0) return null
        return { p, score: score + p.ratingCount / 1000 }
      })
      .filter((x): x is { p: Product; score: number } => x !== null)
      .sort((a, b) => b.score - a.score)

  // Every word must match; if nothing does, fall back to products that match any word.
  let scored = scoreAll(true)
  if (scored.length === 0) scored = scoreAll(false)
  return { items: summarize(scored.map((s) => s.p)), correctedQuery: corrected }
}
