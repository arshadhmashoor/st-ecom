"use server"

import { eq } from "drizzle-orm"
import { refresh } from "next/cache"
import { z } from "zod"

import { db, schema } from "@/db"
import { getCurrentUser } from "@/lib/auth/session"
import { done, fail, type ActionResult } from "@/server/actions/result"

/**
 * Queues a failed email again as a new outbox entry; the failed attempt stays in the log. Delivery
 * isn't connected yet, so the new entry is recorded as "logged", like every other email.
 */
export async function retryEmail(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (user?.role !== "admin") return fail("Only store admins can do that. Sign in again with an admin account.")
  const parsed = z.object({ id: z.uuid() }).safeParse(input)
  if (!parsed.success) return fail("That email couldn't be found.")

  const [email] = await db().select().from(schema.emailLog).where(eq(schema.emailLog.id, parsed.data.id))
  if (!email) return fail("That email couldn't be found.")
  if (email.status !== "failed") return fail("Only failed emails can be retried.")

  await db().insert(schema.emailLog).values({
    toAddress: email.toAddress,
    subject: email.subject,
    template: email.template,
    orderId: email.orderId,
    userId: email.userId,
    status: "logged",
    preview: email.preview,
  })
  refresh()
  return done()
}
