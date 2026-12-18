import { z } from "zod"

/**
 * The product editor's fields, shared by the form (instant feedback) and the save action (the
 * check that counts). Prices are typed in rupees ("14990", or "14990.50") and stored as cents.
 *
 * Required: name, brand, tags, short description, description, price, category, each variant's
 * SKU and at least one image (mediaInputSchema). Everything else may be left empty; see
 * normalizeProduct for what an empty field becomes.
 */

const money = /^\d+(\.\d{1,2})?$/
const optionalMoney = /^(\d+(\.\d{1,2})?)?$/

/** "Galaxy A55 5G" → "galaxy-a55-5g" */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 120)
    .replace(/^-+|-+$/g, "")

export const productFormSchema = z
  .object({
    name: z.string().trim().min(1, "Add the name").min(3, "Use at least 3 characters").max(120),
    slug: z
      .string()
      .trim()
      .max(120)
      .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Lowercase letters and numbers, joined by dashes"),
    brand: z.string().trim().min(1, "Add the brand").max(60),
    shortDescription: z.string().trim().min(10, "Write a short sentence").max(160, "Keep it under 160 characters"),
    description: z.string().trim().min(20, "Write a little more").max(5000),
    status: z.enum(["draft", "active", "archived"]),
    categorySlug: z.string().min(1, "Pick a category"),
    featured: z.boolean(),
    tags: z
      .string()
      .max(500)
      .refine((v) => v.split(",").some((t) => t.trim()), "Add at least one tag"),
    price: z.string().regex(money, "Enter a price in rupees, like 14990"),
    compareAt: z.string().regex(optionalMoney, "Enter a price in rupees, like 16990"),
    optionLabel: z.string().trim().max(40),
    variants: z
      .array(
        z.object({
          id: z.string(),
          name: z.string().trim().max(80),
          sku: z.string().trim().min(1, "Add a SKU").max(40).regex(/^[A-Z0-9-]+$/, "Capitals, digits, dashes"),
          colorHex: z.string().regex(/^(#[0-9a-fA-F]{6})?$/, "Pick a colour"),
          price: z.string().regex(optionalMoney, "e.g. 14990"),
          stock: z.number({ error: "Number" }).int("Whole number").min(0, "0 or more").max(100_000, "Too many"),
        })
      )
      .min(1, "Add at least one variant")
      .max(60, "Up to 60 variants"),
    specs: z.array(z.object({ label: z.string().trim().max(60), value: z.string().trim().max(200) })).max(30),
  })
  .superRefine((v, ctx) => {
    // A lone variant may stay unnamed; once there's a choice to make, each one needs a name.
    if (v.variants.length > 1) {
      v.variants.forEach((x, i) => {
        if (!x.name) ctx.addIssue({ code: "custom", path: ["variants", i, "name"], message: "Name it" })
      })
    }
    // Blank spec rows are dropped; a half-filled one needs its other half.
    v.specs.forEach((s, i) => {
      if (s.label && !s.value) ctx.addIssue({ code: "custom", path: ["specs", i, "value"], message: "Add the value" })
      if (s.value && !s.label) ctx.addIssue({ code: "custom", path: ["specs", i, "label"], message: "Add the label" })
    })
  })
  .refine((v) => !v.compareAt || Number(v.compareAt) > Number(v.price), {
    path: ["compareAt"],
    message: "Should be higher than the price",
  })
  .refine((v) => new Set(v.variants.map((x) => x.sku)).size === v.variants.length, {
    path: ["variants"],
    message: "Each variant needs its own SKU",
  })

export type ProductFormValues = z.infer<typeof productFormSchema>

/**
 * What a valid form saves as: an unnamed lone variant is "Default" and blank spec rows are dropped.
 * An empty URL is left empty here; the save action builds a free one from the name.
 */
export function normalizeProduct(v: ProductFormValues): ProductFormValues {
  return {
    ...v,
    variants: v.variants.map((x) => ({ ...x, name: x.name || "Default" })),
    specs: v.specs.filter((s) => s.label || s.value),
  }
}

/** One gallery image as the editor sends it: saved media keep their id, uploads carry their ImageKit file id. */
export const mediaInputSchema = z
  .array(
    z.object({
      id: z.string().optional(),
      url: z.string().max(500),
      alt: z.string().trim().max(200),
      fileId: z.string().max(100).optional(),
    })
  )
  .min(1, "Add at least one image")
  .max(12, "Up to 12 images")

export const toCents = (rupees: string) => Math.round(Number(rupees) * 100)

/**
 * A variant's colour and option come from its name: "Midnight / 256 GB" is colour Midnight with
 * option 256 GB. A single name is the option when the product has an option name and no swatch
 * was picked, otherwise the colour.
 */
export function splitVariantName(name: string, colorHex: string, optionLabel: string) {
  const parts = name.split(" / ").map((s) => s.trim())
  if (parts.length === 2 && parts[0] && parts[1]) return { color: parts[0], option: parts[1] }
  if (optionLabel && !colorHex) return { color: undefined, option: name }
  return { color: colorHex ? name : undefined, option: undefined }
}
