import "server-only"

import { and, count, desc, eq, ne, sql } from "drizzle-orm"

import { categoryTree } from "@/config/categories"
import { db, schema } from "@/db"
import { requireAdmin } from "@/lib/auth/session"
import { minPrice, totalStock } from "@/lib/product"
import type { Product, Review } from "@/lib/types"
import { loadAllProducts, loadProduct, toReview } from "@/server/queries/catalog"
import { isUuid } from "@/server/queries/orders"

/** Admin reads: every product regardless of status, plus stock and review views. Never cached. */

export type AdminProductRow = {
  id: string
  slug: string
  name: string
  brand: string
  image: string
  status: Product["status"]
  categorySlug: string
  department: string
  priceCents: number
  stock: number
  variantCount: number
  /** Units on paid orders; a product that has sold is archived rather than deleted. */
  hasOrders: boolean
  updatedAt: string
}

/** Product ids that appear on at least one order. */
async function productIdsWithOrders(): Promise<Set<string>> {
  const rows = await db()
    .selectDistinct({ id: schema.orderItems.productId })
    .from(schema.orderItems)
    .where(sql`${schema.orderItems.productId} is not null`)
  return new Set(rows.map((r) => r.id!))
}

export async function getAdminProducts(): Promise<AdminProductRow[]> {
  await requireAdmin()
  const [products, sold] = await Promise.all([loadAllProducts(), productIdsWithOrders()])
  return products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    image: p.media[0]?.url ?? "",
    status: p.status,
    categorySlug: p.categorySlug,
    department: p.department,
    priceCents: p.variants.length ? minPrice(p) : p.basePriceCents,
    stock: totalStock(p),
    variantCount: p.variants.length,
    hasOrders: sold.has(p.id),
    updatedAt: p.updatedAt ?? p.createdAt,
  }))
}

export async function getAdminProduct(id: string): Promise<(Product & { hasOrders: boolean }) | undefined> {
  await requireAdmin()
  if (!isUuid(id)) return undefined
  const [product, [{ n }]] = await Promise.all([
    loadProduct(id),
    db().select({ n: count() }).from(schema.orderItems).where(eq(schema.orderItems.productId, id)),
  ])
  return product && { ...product, hasOrders: n > 0 }
}

export type InventoryRow = {
  productId: string
  productName: string
  image: string
  variantId: string
  variantName: string
  sku: string
  stock: number
  priceCents: number
}

export async function getInventory(): Promise<InventoryRow[]> {
  await requireAdmin()
  const firstImage = sql<string>`coalesce((select m.url from product_media m where m.product_id = ${schema.products.id} order by m.sort_order limit 1), '')`
  return db()
    .select({
      productId: schema.products.id,
      productName: schema.products.name,
      image: firstImage,
      variantId: schema.productVariants.id,
      variantName: schema.productVariants.name,
      sku: schema.productVariants.sku,
      stock: schema.productVariants.stock,
      priceCents: sql<number>`coalesce(${schema.productVariants.priceCents}, ${schema.products.basePriceCents})`,
    })
    .from(schema.productVariants)
    .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
    .where(ne(schema.products.status, "archived"))
    .orderBy(schema.products.name, schema.productVariants.sortOrder)
}

export async function getCategoryRows() {
  await requireAdmin()
  const rows = await db()
    .select({ slug: schema.categories.slug, n: count(schema.products.id) })
    .from(schema.categories)
    .leftJoin(schema.products, and(eq(schema.products.categoryId, schema.categories.id), ne(schema.products.status, "archived")))
    .groupBy(schema.categories.slug)
  const counts = new Map(rows.map((r) => [r.slug, r.n]))
  return categoryTree.map((d) => ({
    slug: d.slug,
    name: d.name,
    description: d.description,
    productCount: d.children.reduce((s, c) => s + (counts.get(c.slug) ?? 0), counts.get(d.slug) ?? 0),
    children: d.children.map((c) => ({ slug: c.slug, name: c.name, productCount: counts.get(c.slug) ?? 0 })),
  }))
}

export type AdminReviewRow = Review & { productName: string; productSlug: string; image: string }

export async function getAdminReviews(): Promise<AdminReviewRow[]> {
  await requireAdmin()
  const firstImage = sql<string>`coalesce((select m.url from product_media m where m.product_id = ${schema.products.id} order by m.sort_order limit 1), '')`
  const rows = await db()
    .select({ review: schema.reviews, productName: schema.products.name, productSlug: schema.products.slug, image: firstImage })
    .from(schema.reviews)
    .innerJoin(schema.products, eq(schema.products.id, schema.reviews.productId))
    .orderBy(desc(schema.reviews.createdAt))
  return rows.map((r) => ({ ...toReview(r.review), productName: r.productName, productSlug: r.productSlug, image: r.image }))
}
