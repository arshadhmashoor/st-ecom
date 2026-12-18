/**
 * Domain types shared by the UI. The queries in src/server/queries map database rows (src/db/schema.ts)
 * to these shapes, so components never depend on the table layout.
 */
import type { DepartmentSlug } from "@/config/categories"

export type ProductStatus = "draft" | "active" | "archived"

export type ProductMedia = {
  /** Database id; absent for media added in the editor but not saved yet. */
  id?: string
  url: string
  alt: string
}

export type ProductVariant = {
  id: string
  sku: string
  /** Display name, e.g. "Midnight / 256 GB". */
  name: string
  color?: string
  colorHex?: string
  /** Value for the product's `optionLabel` (e.g. "256 GB", "iPhone 16 Pro", "2 m"). */
  option?: string
  /** Overrides the product's base price when set. */
  priceCents?: number
  stock: number
  isDefault?: boolean
}

export type ProductSpec = { label: string; value: string }

export type Product = {
  id: string
  slug: string
  name: string
  brand: string
  /** Subcategory slug; the department is derived from the category tree. */
  categorySlug: string
  department: DepartmentSlug
  shortDescription: string
  description: string
  status: ProductStatus
  basePriceCents: number
  compareAtPriceCents?: number
  tags: string[]
  optionLabel?: string
  specs: ProductSpec[]
  compatibleWith: string[]
  featured: boolean
  ratingAvg: number
  ratingCount: number
  media: ProductMedia[]
  variants: ProductVariant[]
  createdAt: string
  updatedAt?: string
}

/** The slice of a product that cards, search results and the cart need. */
export type ProductSummary = {
  id: string
  slug: string
  name: string
  brand: string
  department: DepartmentSlug
  categorySlug: string
  priceCents: number
  /** Variants have different prices (show "From"). */
  hasPriceRange: boolean
  compareAtPriceCents?: number
  ratingAvg: number
  ratingCount: number
  image: string
  badge?: "Best seller" | "New" | "Sale" | "Low stock" | "Sold out"
  colors: { name: string; hex: string }[]
  inStock: boolean
  defaultVariant: {
    id: string
    sku: string
    name: string
    priceCents: number
    stock: number
  }
}

export type Review = {
  id: string
  productId: string
  author: string
  rating: number
  title: string
  body: string
  status: "published" | "hidden"
  verified: boolean
  createdAt: string
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "partially_refunded"

export type Address = {
  name: string
  line1: string
  line2?: string
  city: string
  state: string
  postalCode: string
  country: string
}

export type OrderItem = {
  productId: string
  productSlug: string
  variantId: string
  productName: string
  variantName: string
  sku: string
  imageUrl: string
  unitPriceCents: number
  quantity: number
}

export type OrderEvent = {
  status: OrderStatus
  note: string
  createdAt: string
}

export type Order = {
  id: string
  orderNumber: string
  customerId?: string
  email: string
  customerName: string
  status: OrderStatus
  items: OrderItem[]
  subtotalCents: number
  shippingCents: number
  taxCents: number
  totalCents: number
  refundedCents: number
  shippingMethod: "standard" | "express"
  /** Collected at checkout; absent only if checkout ended before an address was given. */
  shippingAddress?: Address
  carrier?: string
  trackingNumber?: string
  trackingUrl?: string
  accessToken: string
  /** Set when the order was paid by card through Stripe; absent for a simulated test payment. */
  stripePaymentIntentId?: string
  createdAt: string
  paidAt?: string
  shippedAt?: string
  deliveredAt?: string
  events: OrderEvent[]
}

export type Customer = {
  id: string
  name: string
  email: string
  role: "customer" | "admin"
  createdAt: string
  city: string
  state: string
}

export type EmailTemplate = "order-confirmation" | "order-shipped" | "order-delivered" | "order-refunded" | "password-reset"

export type EmailLogEntry = {
  id: string
  to: string
  subject: string
  template: EmailTemplate
  orderNumber?: string
  status: "sent" | "failed" | "logged"
  createdAt: string
  preview: string
}
