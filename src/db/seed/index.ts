/**
 * Seeds the store's tables from the sample data in src/lib/mock: the category tree, 39 products
 * with variants and photos, about 90 days of orders (with items, timelines and emails) and reviews.
 *
 *   npm run db:seed            # only into an empty catalog
 *   npm run db:seed -- --force # wipes the store's tables first (orders, reviews and wishlists too)
 *
 * Dates in the sample data are relative to a fixed "today" (MOCK_NOW); they are moved so the
 * newest order lands just before the moment the seed runs, which keeps the dashboard current.
 * Neon Auth's tables (users, sessions) are never touched.
 */
import { config } from "dotenv"

config({ path: ".env.local", quiet: true })

import { randomBytes, randomUUID } from "node:crypto"

import { count, sql } from "drizzle-orm"

import { categoryTree } from "@/config/categories"
import { schema, transaction } from "@/db"
import { emailLog as sampleEmails } from "@/lib/mock/emails"
import { orders as sampleOrders } from "@/lib/mock/orders"
import { products as sampleProducts } from "@/lib/mock/products"
import { MOCK_NOW } from "@/lib/mock/random"
import { reviews as sampleReviews } from "@/lib/mock/reviews"

const force = process.argv.includes("--force")
const now = Date.now()
const shift = now - Date.parse(MOCK_NOW)
const at = (iso: string, extra = 0) => new Date(Date.parse(iso) + shift - extra)

async function insertChunks<T extends Record<string, unknown>>(
  insert: (rows: T[]) => Promise<unknown>,
  rows: T[],
  size = 400
) {
  for (let i = 0; i < rows.length; i += size) await insert(rows.slice(i, i + size))
}

async function main() {
  const summary = await transaction(async (tx) => {
    const [{ n: existing }] = await tx.select({ n: count() }).from(schema.products)
    if (existing > 0 && !force) {
      throw new Error(
        `The catalog already has ${existing} products. Run "npm run db:seed -- --force" to wipe the store's tables and seed again.`
      )
    }
    if (existing > 0) {
      await tx.execute(sql`
        truncate table email_log, inventory_adjustments, order_events, order_items, orders,
          wishlist_items, reviews, product_media, product_variants, products, categories
      `)
    }

    /* Categories */
    const categoryIds = new Map<string, string>()
    const categoryRows: (typeof schema.categories.$inferInsert)[] = []
    categoryTree.forEach((d, i) => {
      const id = randomUUID()
      categoryIds.set(d.slug, id)
      categoryRows.push({ id, slug: d.slug, name: d.name, description: d.description, sortOrder: i })
      d.children.forEach((c, j) => {
        const childId = randomUUID()
        categoryIds.set(c.slug, childId)
        categoryRows.push({ id: childId, parentId: id, slug: c.slug, name: c.name, sortOrder: j })
      })
    })
    // Departments first, so the children's parent ids exist.
    await tx.insert(schema.categories).values(categoryRows.filter((c) => !c.parentId))
    await tx.insert(schema.categories).values(categoryRows.filter((c) => c.parentId))

    /* Products */
    const productIds = new Map<string, string>()
    const variantIds = new Map<string, string>()
    const productRows: (typeof schema.products.$inferInsert)[] = []
    const variantRows: (typeof schema.productVariants.$inferInsert)[] = []
    const mediaRows: (typeof schema.productMedia.$inferInsert)[] = []
    for (const p of sampleProducts) {
      const id = randomUUID()
      productIds.set(p.id, id)
      productRows.push({
        id,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        categoryId: categoryIds.get(p.categorySlug)!,
        shortDescription: p.shortDescription,
        description: p.description,
        status: p.status,
        basePriceCents: p.basePriceCents,
        compareAtPriceCents: p.compareAtPriceCents ?? null,
        tags: p.tags,
        optionLabel: p.optionLabel ?? null,
        specs: p.specs,
        compatibleWith: p.compatibleWith,
        featured: p.featured,
        ratingAvg: p.ratingAvg,
        ratingCount: p.ratingCount,
        createdAt: at(p.createdAt),
        updatedAt: at(p.createdAt),
      })
      p.variants.forEach((v, i) => {
        const variantId = randomUUID()
        variantIds.set(v.id, variantId)
        variantRows.push({
          id: variantId,
          productId: id,
          sku: v.sku,
          name: v.name,
          color: v.color ?? null,
          colorHex: v.colorHex ?? null,
          option: v.option ?? null,
          priceCents: v.priceCents ?? null,
          stock: v.stock,
          isDefault: v.isDefault ?? false,
          sortOrder: i,
        })
      })
      p.media.forEach((m, i) => mediaRows.push({ productId: id, url: m.url, alt: m.alt, sortOrder: i }))
    }
    await insertChunks((rows) => tx.insert(schema.products).values(rows), productRows)
    await insertChunks((rows) => tx.insert(schema.productVariants).values(rows), variantRows)
    await insertChunks((rows) => tx.insert(schema.productMedia).values(rows), mediaRows)

    /* Orders */
    const orderIds = new Map<string, string>()
    // Orders whose later steps would land in the future are moved back as a whole, timeline included.
    const orderBackdate = new Map<string, number>()
    const orderRows: (typeof schema.orders.$inferInsert)[] = []
    const itemRows: (typeof schema.orderItems.$inferInsert)[] = []
    const eventRows: (typeof schema.orderEvents.$inferInsert)[] = []
    for (const o of sampleOrders) {
      const stamps = [o.createdAt, o.paidAt, o.shippedAt, o.deliveredAt, ...o.events.map((e) => e.createdAt)]
      const latest = Math.max(...stamps.filter((s): s is string => !!s).map((s) => Date.parse(s) + shift))
      const back = latest > now ? latest - now + 10 * 60_000 : 0
      orderBackdate.set(o.orderNumber, back)
      const when = (iso?: string) => (iso ? at(iso, back) : null)

      const id = randomUUID()
      orderIds.set(o.orderNumber, id)
      orderRows.push({
        id,
        orderNumber: o.orderNumber,
        userId: null,
        email: o.email,
        customerName: o.customerName,
        status: o.status,
        subtotalCents: o.subtotalCents,
        shippingCents: o.shippingCents,
        taxCents: o.taxCents,
        totalCents: o.totalCents,
        refundedCents: o.refundedCents,
        shippingMethod: o.shippingMethod,
        shippingAddress: o.shippingAddress,
        carrier: o.carrier ?? null,
        trackingNumber: o.trackingNumber ?? null,
        trackingUrl: o.trackingUrl ?? null,
        accessToken: randomBytes(18).toString("base64url"),
        createdAt: when(o.createdAt)!,
        updatedAt: when(stamps.filter(Boolean).at(-1))!,
        paidAt: when(o.paidAt),
        shippedAt: when(o.shippedAt),
        deliveredAt: when(o.deliveredAt),
      })
      o.items.forEach((item, i) =>
        itemRows.push({
          orderId: id,
          productId: productIds.get(item.productId) ?? null,
          variantId: variantIds.get(item.variantId) ?? null,
          productSlug: item.productSlug,
          productName: item.productName,
          variantName: item.variantName,
          sku: item.sku,
          imageUrl: item.imageUrl,
          unitPriceCents: item.unitPriceCents,
          quantity: item.quantity,
          sortOrder: i,
        })
      )
      for (const e of o.events) eventRows.push({ orderId: id, status: e.status, note: e.note, createdAt: when(e.createdAt)! })
    }
    await insertChunks((rows) => tx.insert(schema.orders).values(rows), orderRows, 200)
    await insertChunks((rows) => tx.insert(schema.orderItems).values(rows), itemRows)
    await insertChunks((rows) => tx.insert(schema.orderEvents).values(rows), eventRows)

    // The next real order continues the numbering.
    const lastNumber = Math.max(...sampleOrders.map((o) => Number(o.orderNumber.slice(3))))
    await tx.execute(sql`select setval('order_number_seq', ${lastNumber})`)

    /* Emails: none of the sample addresses are real inboxes, so they are "logged", not "sent". */
    const emailRows: (typeof schema.emailLog.$inferInsert)[] = sampleEmails.map((e) => {
      const back = e.orderNumber ? (orderBackdate.get(e.orderNumber) ?? 0) : 0
      const created = at(e.createdAt, back)
      return {
        toAddress: e.to,
        subject: e.subject,
        template: e.template,
        orderId: e.orderNumber ? (orderIds.get(e.orderNumber) ?? null) : null,
        status: e.status === "sent" ? "logged" : e.status,
        preview: e.preview,
        createdAt: created.getTime() > now ? new Date(now - 60_000) : created,
      }
    })
    await insertChunks((rows) => tx.insert(schema.emailLog).values(rows), emailRows)

    /* Reviews */
    const reviewRows: (typeof schema.reviews.$inferInsert)[] = sampleReviews.map((r) => ({
      productId: productIds.get(r.productId)!,
      userId: null,
      authorName: r.author,
      rating: r.rating,
      title: r.title,
      body: r.body,
      status: r.status,
      verified: r.verified,
      createdAt: at(r.createdAt),
    }))
    await insertChunks((rows) => tx.insert(schema.reviews).values(rows), reviewRows)

    return {
      categories: categoryRows.length,
      products: productRows.length,
      variants: variantRows.length,
      media: mediaRows.length,
      orders: orderRows.length,
      orderItems: itemRows.length,
      orderEvents: eventRows.length,
      emails: emailRows.length,
      reviews: reviewRows.length,
      nextOrderNumber: `CR-${lastNumber + 1}`,
    }
  })
  console.table(summary)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
