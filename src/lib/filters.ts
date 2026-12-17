/**
 * Catalog filters and their URL form. Shared by the server (to parse a request) and the filter
 * panel (to build the next URL), so the URL is the single source of filter state.
 *
 *   ?brand=Voltaire,Lumen&color=Pearl&device=iPhone%2016&min=10&max=80&rating=4&stock=1&sort=newest&page=2
 */
export const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
] as const

export type SortValue = (typeof sortOptions)[number]["value"]

export type ProductFilters = {
  /** Department or subcategory slug (from the route on category pages). */
  category?: string
  brands: string[]
  colors: string[]
  devices: string[]
  minPrice?: number
  maxPrice?: number
  minRating?: number
  inStock: boolean
  sort: SortValue
  page: number
}

export type RawSearchParams = Record<string, string | string[] | undefined>

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const list = (v: string | string[] | undefined) =>
  (v == null ? [] : Array.isArray(v) ? v : v.split(",")).map((s) => s.trim()).filter(Boolean)
const num = (v: string | string[] | undefined) => {
  const n = Number(first(v))
  return Number.isFinite(n) && n > 0 ? n : undefined
}

export function parseFilters(params: RawSearchParams, category?: string): ProductFilters {
  const sort = first(params.sort) as SortValue | undefined
  return {
    category: category ?? first(params.category),
    brands: list(params.brand),
    colors: list(params.color),
    devices: list(params.device),
    minPrice: num(params.min),
    maxPrice: num(params.max),
    minRating: num(params.rating),
    inStock: first(params.stock) === "1",
    sort: sortOptions.some((o) => o.value === sort) ? sort! : "featured",
    page: Math.max(1, Math.floor(num(params.page) ?? 1)),
  }
}

/** Serialises filters back to a query string. `extra` keeps unrelated params such as `q`. */
export function filtersToQuery(filters: ProductFilters, extra: Record<string, string | undefined> = {}): string {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v)
  if (filters.brands.length) p.set("brand", filters.brands.join(","))
  if (filters.colors.length) p.set("color", filters.colors.join(","))
  if (filters.devices.length) p.set("device", filters.devices.join(","))
  if (filters.minPrice) p.set("min", String(filters.minPrice))
  if (filters.maxPrice) p.set("max", String(filters.maxPrice))
  if (filters.minRating) p.set("rating", String(filters.minRating))
  if (filters.inStock) p.set("stock", "1")
  if (filters.sort !== "featured") p.set("sort", filters.sort)
  if (filters.page > 1) p.set("page", String(filters.page))
  const s = p.toString()
  return s ? `?${s}` : ""
}

export function activeFilterCount(f: ProductFilters): number {
  return (
    f.brands.length +
    f.colors.length +
    f.devices.length +
    (f.minPrice || f.maxPrice ? 1 : 0) +
    (f.minRating ? 1 : 0) +
    (f.inStock ? 1 : 0)
  )
}
