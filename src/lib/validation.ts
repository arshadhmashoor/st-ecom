import { z } from "zod"

/** Shared by forms and server actions: the server never trusts the client's checks. */

/** Sri Lanka's 25 districts. An address keeps its district in the `state` field. */
export const DISTRICTS = [
  "Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo", "Galle", "Gampaha", "Hambantota", "Jaffna",
  "Kalutara", "Kandy", "Kegalle", "Kilinochchi", "Kurunegala", "Mannar", "Matale", "Matara", "Monaragala",
  "Mullaitivu", "Nuwara Eliya", "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya",
] as const

export const addressSchema = z.object({
  name: z.string().trim().min(2, "Enter the recipient's name.").max(80),
  line1: z.string().trim().min(3, "Enter a street address.").max(120),
  line2: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => v || undefined),
  city: z.string().trim().min(2, "Enter a city or town.").max(60),
  /** The district, e.g. "Colombo". */
  state: z
    .string()
    .trim()
    .refine((s) => (DISTRICTS as readonly string[]).includes(s), "Choose your district."),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Use the 5-digit postal code (e.g. 00300)."),
  country: z.literal("LK").default("LK"),
})

export type AddressInput = z.input<typeof addressSchema>
