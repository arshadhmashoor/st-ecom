import "server-only"

import { requireAdmin } from "@/lib/auth/session"
import { categoryTree } from "@/config/categories"
import { products } from "@/lib/mock/products"
import { reviews } from "@/lib/mock/reviews"
import { minPrice, totalStock } from "@/lib/product"
import type { Product, Review } from "@/lib/types"

/** Admin reads: every product regardless of status, plus stock and review views. */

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
  updatedAt: string
}

export async function getAdminProducts(): Promise<AdminProductRow[]> {
  await requireAdmin()
  return products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    image: p.media[0].url,
    status: p.status,
    categorySlug: p.categorySlug,
    department: p.department,
    priceCents: minPrice(p),
    stock: totalStock(p),
    variantCount: p.variants.length,
    updatedAt: p.createdAt,
  }))
}

export async function getAdminProduct(id: string): Promise<Product | undefined> {
  await requireAdmin()
  return products.find((p) => p.id === id)
}

export async function getAdminProductIds(): Promise<string[]> {
  return products.map((p) => p.id)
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
  return products
    .filter((p) => p.status !== "archived")
    .flatMap((p) =>
      p.variants.map((v) => ({
        productId: p.id,
        productName: p.name,
        image: p.media[0].url,
        variantId: v.id,
        variantName: v.name,
        sku: v.sku,
        stock: v.stock,
        priceCents: v.priceCents ?? p.basePriceCents,
      }))
    )
}

export async function getCategoryRows() {
  await requireAdmin()
  return categoryTree.map((d) => ({
    slug: d.slug,
    name: d.name,
    description: d.description,
    productCount: products.filter((p) => p.department === d.slug).length,
    children: d.children.map((c) => ({
      slug: c.slug,
      name: c.name,
      productCount: products.filter((p) => p.categorySlug === c.slug).length,
    })),
  }))
}

export type AdminReviewRow = Review & { productName: string; productSlug: string; image: string }

export async function getAdminReviews(): Promise<AdminReviewRow[]> {
  await requireAdmin()
  return reviews.map((r) => {
    const p = products.find((x) => x.id === r.productId)!
    return { ...r, productName: p.name, productSlug: p.slug, image: p.media[0].url }
  })
}
