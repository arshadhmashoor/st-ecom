"use server"

import { sql } from "drizzle-orm"
import { z } from "zod"

import { db, schema } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { addressSchema } from "@/lib/validation"
import { done, fail, ok, type ActionResult } from "@/server/actions/result"
import { getCustomerProfile } from "@/server/queries/customer"

const SIGNED_OUT = "Your session has ended. Sign in again to save changes."

/** Saves the default shipping address used to prefill checkout. */
export async function saveAddress(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return fail(SIGNED_OUT)
  const parsed = addressSchema.safeParse(input)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the address and try again.")

  await db()
    .insert(schema.customerProfiles)
    .values({ userId: user.id, address: parsed.data })
    .onConflictDoUpdate({
      target: schema.customerProfiles.userId,
      set: { address: parsed.data, updatedAt: sql`now()` },
    })
  return done()
}

const preferenceSchema = z.object({ key: z.enum(["restock", "newsletter"]), value: z.boolean() })

/** Turns one optional email type on or off. Order emails can't be turned off. */
export async function setEmailPreference(input: unknown): Promise<ActionResult<{ restock: boolean; newsletter: boolean }>> {
  const user = await getCurrentUser()
  if (!user) return fail(SIGNED_OUT)
  const parsed = preferenceSchema.safeParse(input)
  if (!parsed.success) return fail("That setting doesn't exist.")

  const current = (await getCustomerProfile(user.id)).emailPreferences
  const next = { ...current, [parsed.data.key]: parsed.data.value }
  await db()
    .insert(schema.customerProfiles)
    .values({ userId: user.id, emailPreferences: next })
    .onConflictDoUpdate({
      target: schema.customerProfiles.userId,
      set: { emailPreferences: next, updatedAt: sql`now()` },
    })
  return ok(next)
}
