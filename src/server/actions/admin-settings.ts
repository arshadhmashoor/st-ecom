"use server"

import { sql } from "drizzle-orm"
import { updateTag } from "next/cache"
import { z } from "zod"

import { db, schema } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { MAX_TAX_BPS, type TaxSettings } from "@/lib/pricing"
import { fail, ok, type ActionResult } from "@/server/actions/result"
import { SETTINGS_TAG } from "@/server/queries/settings"

const taxInput = z
  .object({
    enabled: z.boolean(),
    /** The percentage as typed, e.g. "7.5". */
    rate: z
      .string()
      .trim()
      .regex(/^\d{1,2}(\.\d{1,2})?$/, "Enter a percentage like 7.5, with up to two decimals."),
  })
  .transform((v) => ({ enabled: v.enabled, rateBps: Math.round(Number(v.rate) * 100) }))
  .refine((v) => v.rateBps <= MAX_TAX_BPS, { message: `The rate can be at most ${MAX_TAX_BPS / 100}%.` })
  .refine((v) => !v.enabled || v.rateBps > 0, { message: "Enter a rate above 0% to charge tax." })

/**
 * Turns tax on or off and sets its rate. New checkouts use it at once; orders already placed keep
 * the tax they were charged.
 */
export async function saveTaxSettings(input: unknown): Promise<ActionResult<TaxSettings>> {
  const user = await getCurrentUser()
  if (user?.role !== "admin") return fail("Only store admins can change settings. Sign in again with an admin account.")
  const parsed = taxInput.safeParse(input)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the tax rate.")
  const { enabled, rateBps } = parsed.data

  const values = { taxEnabled: enabled, taxRateBps: rateBps, updatedBy: user.id }
  await db()
    .insert(schema.storeSettings)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: schema.storeSettings.id, set: { ...values, updatedAt: sql`now()` } })

  // The header, cart and checkout show the new setting from now on.
  updateTag(SETTINGS_TAG)
  return ok({ enabled, rateBps })
}
