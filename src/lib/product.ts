import type { Product, ProductSummary, ProductVariant } from "@/lib/types"

export const LOW_STOCK_THRESHOLD = 5

export function variantPrice(product: Pick<Product, "basePriceCents">, variant: ProductVariant): number {
  return variant.priceCents ?? product.basePriceCents
}

export function defaultVariant(product: Product): ProductVariant {
  return product.variants.find((v) => v.isDefault) ?? product.variants[0]
}

export function totalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + v.stock, 0)
}

/** The lowest price across variants ("From $X" on cards). */
export function minPrice(product: Product): number {
  return Math.min(...product.variants.map((v) => variantPrice(product, v)))
}

export function hasPriceRange(product: Product): boolean {
  const prices = new Set(product.variants.map((v) => variantPrice(product, v)))
  return prices.size > 1
}

/** Unique colours in variant order. */
export function productColors(product: Product): { name: string; hex: string }[] {
  const seen = new Map<string, string>()
  for (const v of product.variants) {
    if (v.color && v.colorHex && !seen.has(v.color)) seen.set(v.color, v.colorHex)
  }
  return [...seen].map(([name, hex]) => ({ name, hex }))
}

/** Unique option values (storage, model, length…) in variant order. */
export function productOptions(product: Product): string[] {
  return [...new Set(product.variants.map((v) => v.option).filter((o): o is string => !!o))]
}

const DAY = 86_400_000

export function isNewArrival(product: Product, now: string): boolean {
  return Date.parse(now) - Date.parse(product.createdAt) < 30 * DAY
}

export function toSummary(product: Product, now: string): ProductSummary {
  const dv = defaultVariant(product)
  const stock = totalStock(product)
  const onSale = product.compareAtPriceCents != null && product.compareAtPriceCents > product.basePriceCents
  let badge: ProductSummary["badge"]
  if (stock === 0) badge = "Sold out"
  else if (onSale) badge = "Sale"
  else if (isNewArrival(product, now)) badge = "New"
  else if (product.featured && product.ratingCount > 200) badge = "Best seller"
  else if (stock <= LOW_STOCK_THRESHOLD) badge = "Low stock"

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    department: product.department,
    categorySlug: product.categorySlug,
    priceCents: minPrice(product),
    hasPriceRange: hasPriceRange(product),
    compareAtPriceCents: product.compareAtPriceCents,
    ratingAvg: product.ratingAvg,
    ratingCount: product.ratingCount,
    image: product.media[0]?.url ?? "",
    badge,
    colors: productColors(product),
    inStock: stock > 0,
    defaultVariant: {
      id: dv.id,
      sku: dv.sku,
      name: dv.name,
      priceCents: variantPrice(product, dv),
      stock: dv.stock,
    },
  }
}
