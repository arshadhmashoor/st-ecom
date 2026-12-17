import { z } from "zod"

/**
 * The product editor's fields, shared by the form (instant feedback) and the save action (the
 * check that counts). Prices are typed as dollars ("49.99") and stored as cents.
 */

const money = /^\d+(\.\d{1,2})?$/
const optionalMoney = /^(\d+(\.\d{1,2})?)?$/

export const productFormSchema = z
  .object({
    name: z.string().trim().min(3, "Use at least 3 characters").max(120),
    slug: z
      .string()
      .trim()
      .max(120)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Lowercase letters and numbers, joined by dashes"),
    brand: z.string().trim().min(1, "Add the brand").max(60),
    shortDescription: z.string().trim().min(10, "Write a short sentence").max(160, "Keep it under 160 characters"),
    description: z.string().trim().min(20, "Write a little more").max(5000),
    status: z.enum(["draft", "active", "archived"]),
    categorySlug: z.string().min(1, "Pick a category"),
    featured: z.boolean(),
    tags: z.string().max(500),
    price: z.string().regex(money, "Enter a price like 49.99"),
    compareAt: z.string().regex(optionalMoney, "Enter a price like 59.99"),
    optionLabel: z.string().trim().max(40),
    variants: z
      .array(
        z.object({
          id: z.string(),
          name: z.string().trim().min(1, "Name it").max(80),
          sku: z.string().trim().max(40).regex(/^[A-Z0-9-]+$/, "Capitals, digits, dashes"),
          colorHex: z.string().regex(/^(#[0-9a-fA-F]{6})?$/, "Pick a colour"),
          price: z.string().regex(optionalMoney, "e.g. 49.99"),
          stock: z.number({ error: "Number" }).int("Whole number").min(0, "0 or more").max(100_000, "Too many"),
        })
      )
      .min(1, "Add at least one variant")
      .max(60, "Up to 60 variants"),
    specs: z
      .array(z.object({ label: z.string().trim().min(1, "Required").max(60), value: z.string().trim().min(1, "Required").max(200) }))
      .max(30),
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
  .max(12, "Up to 12 images")

export const toCents = (dollars: string) => Math.round(Number(dollars) * 100)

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
