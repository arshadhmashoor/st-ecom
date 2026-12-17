"use server"

import { getUploadAuthParams } from "@imagekit/next/server"
import { and, count, eq, inArray, isNotNull, like, notInArray } from "drizzle-orm"
import { refresh, updateTag } from "next/cache"
import { after } from "next/server"
import { z } from "zod"

import { db, schema, transaction, type Tx } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { mediaInputSchema, normalizeProduct, productFormSchema, slugify, splitVariantName, toCents } from "@/lib/product-schema"
import { fail, ok, pgCode, pgConstraint, pgDetail, type ActionResult } from "@/server/actions/result"
import { CATALOG_TAG } from "@/server/queries/catalog"
import { deleteImagekitFiles, imagekitConfig, isAllowedMediaUrl } from "@/server/services/imagekit"

const NOT_ALLOWED = "Only store admins can do that. Sign in again with an admin account."

async function adminId(): Promise<string | null> {
  const user = await getCurrentUser()
  return user?.role === "admin" ? user.id : null
}

/** A short-lived signature that lets the admin's browser upload one batch of images to ImageKit. */
export async function getUploadSignature(): Promise<
  ActionResult<{ token: string; signature: string; expire: number; publicKey: string }>
> {
  if (!(await adminId())) return fail(NOT_ALLOWED)
  const config = imagekitConfig()
  if (!config) return fail("Image uploads aren't set up: add the ImageKit keys to the environment.")
  const auth = getUploadAuthParams({ privateKey: config.privateKey, publicKey: config.publicKey })
  return ok({ ...auth, publicKey: config.publicKey })
}

const saveInput = z.object({
  id: z.uuid().optional(),
  values: productFormSchema,
  media: mediaInputSchema,
  compatibleWith: z.array(z.string().trim().min(1).max(60)).max(40),
})

/** The first URL slug built from the name that no other product uses: "galaxy-a55", then "galaxy-a55-2"… */
async function freeSlug(name: string, productId?: string) {
  const base = slugify(name) || "product"
  const taken = await db()
    .select({ id: schema.products.id, slug: schema.products.slug })
    .from(schema.products)
    .where(like(schema.products.slug, `${base}%`))
  const used = new Set(taken.filter((t) => t.id !== productId).map((t) => t.slug))
  let slug = base
  for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`
  return slug
}

/** Friendly messages for the unique constraints a save can hit. */
function uniqueViolation(error: unknown): string | null {
  if (pgCode(error) !== "23505") return null
  const constraint = pgConstraint(error)
  if (constraint === "products_slug_unique") return "Another product already uses this URL slug."
  if (constraint === "product_variants_sku_unique") {
    const sku = pgDetail(error)?.match(/=\((.+)\)/)?.[1]
    return `SKU ${sku ?? ""} is already used by another product.`.replace("  ", " ")
  }
  return "Something with the same name already exists."
}

/**
 * Creates or updates a product with its variants, specs and gallery in one transaction. Stock
 * changes made here are logged like any other manual adjustment. Images dropped from the gallery
 * are deleted from ImageKit after the save commits.
 */
export async function saveProduct(input: unknown): Promise<ActionResult<{ id: string }>> {
  const actorId = await adminId()
  if (!actorId) return fail(NOT_ALLOWED)
  const parsed = saveInput.safeParse(input)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the highlighted fields.")
  const { id, media, compatibleWith } = parsed.data
  const v = normalizeProduct(parsed.data.values)
  if (media.some((m) => !isAllowedMediaUrl(m.url))) return fail("One of the images isn't stored with this shop. Upload it again.")

  const [category] = await db()
    .select({ id: schema.categories.id, parentId: schema.categories.parentId })
    .from(schema.categories)
    .where(eq(schema.categories.slug, v.categorySlug))
  if (!category?.parentId) return fail("Pick a category from the list.")

  const fields = {
    slug: v.slug || (await freeSlug(v.name, id)),
    name: v.name,
    brand: v.brand,
    categoryId: category.id,
    shortDescription: v.shortDescription,
    description: v.description,
    status: v.status,
    basePriceCents: toCents(v.price),
    compareAtPriceCents: v.compareAt ? toCents(v.compareAt) : null,
    tags: [...new Set(v.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20),
    optionLabel: v.optionLabel || null,
    specs: v.specs,
    compatibleWith: [...new Set(compatibleWith)],
    featured: v.featured,
    updatedAt: new Date(),
  }
  const variantRow = (x: (typeof v.variants)[number], i: number) => {
    const { color, option } = splitVariantName(x.name, x.colorHex, v.optionLabel)
    return {
      sku: x.sku,
      name: x.name,
      color: color ?? null,
      colorHex: color && x.colorHex ? x.colorHex : null,
      option: option ?? null,
      priceCents: x.price ? toCents(x.price) : null,
      isDefault: i === 0,
      sortOrder: i,
    }
  }

  let removedFiles: string[] = []
  try {
    const productId = await transaction(async (tx: Tx) => {
      let productId = id
      if (productId) {
        const [existing] = await tx
          .select({ id: schema.products.id })
          .from(schema.products)
          .where(eq(schema.products.id, productId))
          .for("update")
        if (!existing) throw new Error("gone")
        await tx.update(schema.products).set(fields).where(eq(schema.products.id, productId))
      } else {
        const [created] = await tx.insert(schema.products).values(fields).returning({ id: schema.products.id })
        productId = created.id
      }

      /* Variants: update the ones that exist, add new ones, delete the rest. */
      const current = await tx
        .select({ id: schema.productVariants.id, stock: schema.productVariants.stock })
        .from(schema.productVariants)
        .where(eq(schema.productVariants.productId, productId))
      const stockById = new Map(current.map((c) => [c.id, c.stock]))
      const keep = v.variants.filter((x) => stockById.has(x.id)).map((x) => x.id)
      await tx
        .delete(schema.productVariants)
        .where(
          and(
            eq(schema.productVariants.productId, productId),
            keep.length ? notInArray(schema.productVariants.id, keep) : undefined
          )
        )
      for (const [i, x] of v.variants.entries()) {
        const row = variantRow(x, i)
        const before = stockById.get(x.id)
        if (before === undefined) {
          const [created] = await tx
            .insert(schema.productVariants)
            .values({ ...row, productId, stock: x.stock })
            .returning({ id: schema.productVariants.id })
          if (x.stock > 0) {
            await tx.insert(schema.inventoryAdjustments).values({ variantId: created.id, delta: x.stock, reason: "manual", actorId })
          }
        } else {
          await tx.update(schema.productVariants).set({ ...row, stock: x.stock }).where(eq(schema.productVariants.id, x.id))
          if (x.stock !== before) {
            await tx.insert(schema.inventoryAdjustments).values({ variantId: x.id, delta: x.stock - before, reason: "manual", actorId })
          }
        }
      }

      /*
       * Media: replace the gallery, remembering which uploaded files are no longer used. Images
       * already in the gallery keep the ImageKit file id stored with them; only fresh uploads
       * bring theirs from the browser.
       */
      const oldMedia = await tx
        .select({ url: schema.productMedia.url, fileId: schema.productMedia.imagekitFileId })
        .from(schema.productMedia)
        .where(and(eq(schema.productMedia.productId, productId), isNotNull(schema.productMedia.imagekitFileId)))
      const fileIdByUrl = new Map(oldMedia.map((m) => [m.url, m.fileId!]))
      const rows = media.map((m, i) => ({
        productId: productId!,
        url: m.url,
        alt: m.alt || v.name,
        imagekitFileId: fileIdByUrl.get(m.url) ?? m.fileId ?? null,
        sortOrder: i,
      }))
      const kept = new Set(rows.map((r) => r.imagekitFileId).filter(Boolean))
      removedFiles = oldMedia.map((m) => m.fileId!).filter((f) => !kept.has(f))
      await tx.delete(schema.productMedia).where(eq(schema.productMedia.productId, productId))
      if (rows.length) await tx.insert(schema.productMedia).values(rows)
      return productId
    })

    if (removedFiles.length) {
      // A file shared with a duplicated product stays until no product uses it.
      const files = removedFiles
      after(async () => deleteImagekitFiles(await unusedFiles(files)))
    }
    updateTag(CATALOG_TAG)
    // An edit re-renders the editor from the stored product; a new product's page is opened by the form.
    if (id) refresh()
    return ok({ id: productId })
  } catch (error) {
    if (error instanceof Error && error.message === "gone") return fail("This product was deleted. Reload the products list.")
    const message = uniqueViolation(error)
    if (message) return fail(message)
    throw error
  }
}

/** Of these ImageKit files, the ones no product's gallery uses any more. */
async function unusedFiles(fileIds: string[]) {
  const used = await db()
    .selectDistinct({ fileId: schema.productMedia.imagekitFileId })
    .from(schema.productMedia)
    .where(inArray(schema.productMedia.imagekitFileId, fileIds))
  const inUse = new Set(used.map((u) => u.fileId))
  return fileIds.filter((f) => !inUse.has(f))
}

/**
 * Deletes a product, or archives it when it appears on past orders so their history stays
 * intact. Its uploaded images are deleted from ImageKit only when the product is really gone.
 */
export async function deleteProduct(input: unknown): Promise<ActionResult<{ archived: boolean }>> {
  const actorId = await adminId()
  if (!actorId) return fail(NOT_ALLOWED)
  const parsed = z.object({ id: z.uuid() }).safeParse(input)
  if (!parsed.success) return fail("That product couldn't be found.")
  const { id } = parsed.data

  const [{ n }] = await db().select({ n: count() }).from(schema.orderItems).where(eq(schema.orderItems.productId, id))
  if (n > 0) {
    await db().update(schema.products).set({ status: "archived", updatedAt: new Date() }).where(eq(schema.products.id, id))
    updateTag(CATALOG_TAG)
    return ok({ archived: true })
  }
  const files = await db()
    .select({ fileId: schema.productMedia.imagekitFileId })
    .from(schema.productMedia)
    .where(and(eq(schema.productMedia.productId, id), isNotNull(schema.productMedia.imagekitFileId)))
  await db().delete(schema.products).where(eq(schema.products.id, id))
  const fileIds = files.map((f) => f.fileId!)
  if (fileIds.length) after(async () => deleteImagekitFiles(await unusedFiles(fileIds)))
  updateTag(CATALOG_TAG)
  return ok({ archived: false })
}

/** Hides a product from the store without deleting anything. */
export async function archiveProduct(input: unknown): Promise<ActionResult> {
  if (!(await adminId())) return fail(NOT_ALLOWED)
  const parsed = z.object({ id: z.uuid() }).safeParse(input)
  if (!parsed.success) return fail("That product couldn't be found.")
  await db().update(schema.products).set({ status: "archived", updatedAt: new Date() }).where(eq(schema.products.id, parsed.data.id))
  updateTag(CATALOG_TAG)
  refresh()
  return { ok: true, data: undefined }
}

/** Copies a product as a draft with fresh SKUs and no stock, ready to edit. */
export async function duplicateProduct(input: unknown): Promise<ActionResult<{ id: string }>> {
  if (!(await adminId())) return fail(NOT_ALLOWED)
  const parsed = z.object({ id: z.uuid() }).safeParse(input)
  if (!parsed.success) return fail("That product couldn't be found.")

  const source = await db().query.products.findFirst({
    where: eq(schema.products.id, parsed.data.id),
    with: { variants: true, media: true },
  })
  if (!source) return fail("That product no longer exists.")

  // The first free "-copy", "-copy-2"… slug, and SKUs suffixed the same way.
  const taken = await db()
    .select({ slug: schema.products.slug })
    .from(schema.products)
    .where(like(schema.products.slug, `${source.slug}-copy%`))
  const used = new Set(taken.map((t) => t.slug))
  let n = 1
  const suffix = () => (n === 1 ? "copy" : `copy-${n}`)
  while (used.has(`${source.slug}-${suffix()}`)) n++

  const newId = await transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.products)
      .values({
        brand: source.brand,
        categoryId: source.categoryId,
        shortDescription: source.shortDescription,
        description: source.description,
        basePriceCents: source.basePriceCents,
        compareAtPriceCents: source.compareAtPriceCents,
        tags: source.tags,
        optionLabel: source.optionLabel,
        specs: source.specs,
        compatibleWith: source.compatibleWith,
        slug: `${source.slug}-${suffix()}`,
        name: `${source.name} (copy)`,
        status: "draft",
        featured: false,
        ratingAvg: 0,
        ratingCount: 0,
      })
      .returning({ id: schema.products.id })
    if (source.variants.length) {
      await tx.insert(schema.productVariants).values(
        source.variants.map((x) => ({
          ...x,
          id: undefined,
          productId: created.id,
          sku: `${x.sku}-${suffix().toUpperCase()}`.slice(0, 40),
          stock: 0,
        }))
      )
    }
    if (source.media.length) {
      await tx.insert(schema.productMedia).values(source.media.map((m) => ({ ...m, id: undefined, productId: created.id })))
    }
    return created.id
  }).catch((error: unknown) => {
    const message = uniqueViolation(error)
    if (message) return { error: message }
    throw error
  })
  if (typeof newId !== "string") return fail(newId.error)
  updateTag(CATALOG_TAG)
  return ok({ id: newId })
}
