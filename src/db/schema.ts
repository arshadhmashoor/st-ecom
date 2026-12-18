/**
 * The store's tables (PLAN.md §2). Users and sessions live in Neon Auth's own `neon_auth` schema;
 * the `user_id` columns here hold its user ids without a foreign key, because that schema is
 * managed by Neon. Money is integer cents everywhere.
 */
import { relations, sql } from "drizzle-orm"
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgSequence,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core"

import type { Address, ProductSpec } from "@/lib/types"

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow()

/* Enums */

export const productStatus = pgEnum("product_status", ["draft", "active", "archived"])
export const mediaType = pgEnum("media_type", ["image", "video"])
export const orderStatus = pgEnum("order_status", [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
  "partially_refunded",
])
export const shippingMethod = pgEnum("shipping_method", ["standard", "express"])
/** reserve/release: stock held for a checkout and given back if it expires (Stripe). */
export const adjustmentReason = pgEnum("adjustment_reason", ["reserve", "release", "sale", "manual", "refund_restock"])
export const reviewStatus = pgEnum("review_status", ["published", "hidden"])
export const emailTemplate = pgEnum("email_template", [
  "order-confirmation",
  "order-shipped",
  "order-delivered",
  "order-refunded",
  "password-reset",
])
export const emailStatus = pgEnum("email_status", ["sent", "failed", "logged"])

/** Order numbers: CR-100100 upwards. The seed moves it past the sample orders. */
export const orderNumberSeq = pgSequence("order_number_seq", { startWith: 100100 })

/* Catalog */

/** Two levels: departments (no parent) and their subcategories. Mirrors src/config/categories.ts. */
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, { onDelete: "restrict" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
})

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    shortDescription: text("short_description").notNull().default(""),
    description: text("description").notNull().default(""),
    status: productStatus("status").notNull().default("draft"),
    basePriceCents: integer("base_price_cents").notNull(),
    compareAtPriceCents: integer("compare_at_price_cents"),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    /** What the variant option means: "Model", "Storage", "Length", "Wattage". */
    optionLabel: text("option_label"),
    specs: jsonb("specs").$type<ProductSpec[]>().notNull().default([]),
    compatibleWith: text("compatible_with").array().notNull().default(sql`'{}'::text[]`),
    featured: boolean("featured").notNull().default(false),
    ratingAvg: real("rating_avg").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    index("products_status_idx").on(t.status),
    check("products_price_check", sql`${t.basePriceCents} >= 0`),
  ]
)

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull(),
    color: text("color"),
    colorHex: text("color_hex"),
    option: text("option"),
    /** Overrides the product's base price when set. */
    priceCents: integer("price_cents"),
    stock: integer("stock").notNull().default(0),
    isDefault: boolean("is_default").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    index("product_variants_product_idx").on(t.productId),
    // The database itself refuses to oversell.
    check("product_variants_stock_check", sql`${t.stock} >= 0`),
  ]
)

export const productMedia = pgTable(
  "product_media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    type: mediaType("type").notNull().default("image"),
    url: text("url").notNull(),
    alt: text("alt").notNull().default(""),
    /** Set for files uploaded to ImageKit, so deleting the media can delete the file too. */
    imagekitFileId: text("imagekit_file_id"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("product_media_product_idx").on(t.productId)]
)

/* Orders */

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderNumber: text("order_number").notNull().unique(),
    /** The Neon Auth user, or null for guest checkouts (and the sample orders). */
    userId: uuid("user_id"),
    email: text("email").notNull(),
    customerName: text("customer_name").notNull(),
    status: orderStatus("status").notNull().default("pending"),
    subtotalCents: integer("subtotal_cents").notNull(),
    shippingCents: integer("shipping_cents").notNull(),
    taxCents: integer("tax_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    refundedCents: integer("refunded_cents").notNull().default(0),
    currency: text("currency").notNull().default("lkr"),
    shippingMethod: shippingMethod("shipping_method").notNull(),
    shippingAddress: jsonb("shipping_address").$type<Address>(),
    carrier: text("carrier"),
    trackingNumber: text("tracking_number"),
    trackingUrl: text("tracking_url"),
    /** Secret for the guest order link (/orders/CR-…?token=…). */
    accessToken: text("access_token").notNull(),
    stripeCheckoutSessionId: text("stripe_checkout_session_id").unique(),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  },
  (t) => [
    index("orders_user_idx").on(t.userId),
    index("orders_email_idx").on(sql`lower(${t.email})`),
    index("orders_created_idx").on(t.createdAt),
    index("orders_status_idx").on(t.status),
    check("orders_refund_check", sql`${t.refundedCents} >= 0 and ${t.refundedCents} <= ${t.totalCents}`),
  ]
)

/** Line items keep a snapshot of what was bought, so editing or deleting a product never changes an order. */
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    productSlug: text("product_slug").notNull(),
    productName: text("product_name").notNull(),
    variantName: text("variant_name").notNull(),
    sku: text("sku").notNull(),
    imageUrl: text("image_url").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    index("order_items_product_idx").on(t.productId),
    check("order_items_quantity_check", sql`${t.quantity} > 0`),
  ]
)

/** The order timeline. */
export const orderEvents = pgTable(
  "order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatus("status").notNull(),
    note: text("note").notNull().default(""),
    actorId: uuid("actor_id"),
    createdAt: createdAt(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)]
)

/** Every stock change, with why it happened. */
export const inventoryAdjustments = pgTable(
  "inventory_adjustments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    reason: adjustmentReason("reason").notNull(),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    actorId: uuid("actor_id"),
    createdAt: createdAt(),
  },
  (t) => [index("inventory_adjustments_variant_idx").on(t.variantId)]
)

/* Reviews and wishlists */

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** Null for the sample reviews, which aren't tied to an account. */
    userId: uuid("user_id"),
    authorName: text("author_name").notNull(),
    rating: smallint("rating").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    status: reviewStatus("status").notNull().default("published"),
    verified: boolean("verified").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    index("reviews_product_idx").on(t.productId),
    // One review per product per account.
    unique("reviews_product_user_unique").on(t.productId, t.userId),
    check("reviews_rating_check", sql`${t.rating} between 1 and 5`),
  ]
)

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    userId: uuid("user_id").notNull(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })]
)

/* Customer settings */

export type EmailPreferences = { restock: boolean; newsletter: boolean }

/** Per-account settings that Neon Auth doesn't hold: the default shipping address and email choices. */
export const customerProfiles = pgTable("customer_profiles", {
  userId: uuid("user_id").primaryKey(),
  address: jsonb("address").$type<Address>(),
  emailPreferences: jsonb("email_preferences")
    .$type<EmailPreferences>()
    .notNull()
    .default({ restock: true, newsletter: false }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

/* Store settings */

/**
 * Store-wide settings in a single row (id 1). Tax is off unless an admin turns it on; the rate is
 * kept while it's off, so switching tax back on restores it.
 */
export const storeSettings = pgTable(
  "store_settings",
  {
    id: smallint("id").primaryKey().default(1),
    taxEnabled: boolean("tax_enabled").notNull().default(false),
    /** Basis points: 750 is 7.5%. */
    taxRateBps: integer("tax_rate_bps").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    updatedBy: uuid("updated_by"),
  },
  (t) => [
    check("store_settings_single_row", sql`${t.id} = 1`),
    check("store_settings_tax_rate_check", sql`${t.taxRateBps} between 0 and 3000`),
  ]
)

/* Email outbox */

/** Every transactional email, sent or not. In the sandbox most are "logged" rather than delivered. */
export const emailLog = pgTable(
  "email_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    toAddress: text("to_address").notNull(),
    subject: text("subject").notNull(),
    template: emailTemplate("template").notNull(),
    orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
    userId: uuid("user_id"),
    status: emailStatus("status").notNull(),
    providerMessageId: text("provider_message_id"),
    preview: text("preview").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("email_log_order_idx").on(t.orderId), index("email_log_created_idx").on(t.createdAt)]
)

/* Relations, for nested reads */

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, { fields: [categories.parentId], references: [categories.id], relationName: "tree" }),
  children: many(categories, { relationName: "tree" }),
  products: many(products),
}))

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  variants: many(productVariants),
  media: many(productMedia),
  reviews: many(reviews),
}))

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, { fields: [productVariants.productId], references: [products.id] }),
}))

export const productMediaRelations = relations(productMedia, ({ one }) => ({
  product: one(products, { fields: [productMedia.productId], references: [products.id] }),
}))

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  events: many(orderEvents),
  emails: many(emailLog),
}))

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}))

export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}))

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
}))

export const wishlistItemsRelations = relations(wishlistItems, ({ one }) => ({
  product: one(products, { fields: [wishlistItems.productId], references: [products.id] }),
}))

export const emailLogRelations = relations(emailLog, ({ one }) => ({
  order: one(orders, { fields: [emailLog.orderId], references: [orders.id] }),
}))
