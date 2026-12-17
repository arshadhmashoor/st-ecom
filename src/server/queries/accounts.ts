import "server-only"

import { sql } from "drizzle-orm"

import { db } from "@/db"
import { isAdminEmail, requireAdmin, type Role } from "@/lib/auth/session"
import { PAID_STATUSES } from "@/lib/orders"

/** How someone signs in: Neon Auth stores Google as "google" and email/password as "credential". */
export type SignInMethod = "google" | "email"

export type AccountRow = {
  id: string
  name: string
  email: string
  image: string | null
  emailVerified: boolean
  role: Role
  signIn: SignInMethod[]
  createdAt: string
  /** Paid orders placed while signed in, and what they came to after refunds. */
  orderCount: number
  totalSpentCents: number
}

const toMethod = (providerId: string): SignInMethod | null =>
  providerId === "google" ? "google" : providerId === "credential" ? "email" : null

/**
 * Everyone who has signed up, read from Neon Auth's own tables (neon_auth schema). Admins only.
 * Only profile columns are selected: never tokens or password hashes. Returns null when the
 * database can't be reached, so the page can say so instead of failing.
 */
export async function listAccounts(): Promise<AccountRow[] | null> {
  await requireAdmin()
  try {
    const paid = sql.raw(PAID_STATUSES.map((st) => `'${st}'`).join(", "))
    const { rows } = await db().execute(sql`
      select u.id, u.name, u.email, u.image, u."emailVerified", u."createdAt",
             coalesce(array_agg(distinct a."providerId") filter (where a."providerId" is not null), '{}') as providers,
             coalesce(o.order_count, 0)::int as "orderCount", coalesce(o.spent, 0)::bigint as "totalSpentCents"
      from neon_auth."user" u
      left join neon_auth.account a on a."userId" = u.id
      left join (
        select user_id, count(*) as order_count, sum(total_cents - refunded_cents) as spent
        from orders where status in (${paid}) and user_id is not null group by user_id
      ) o on o.user_id = u.id
      group by u.id, o.order_count, o.spent
      order by u."createdAt" desc
      limit 500
    `)
    return (rows as {
      id: string
      name: string | null
      email: string
      image: string | null
      emailVerified: boolean
      createdAt: Date | string
      providers: string[]
      orderCount: number
      totalSpentCents: string | number
    }[]).map((r) => ({
      id: r.id,
      name: r.name?.trim() || r.email.split("@")[0],
      email: r.email,
      image: r.image,
      emailVerified: r.emailVerified,
      role: isAdminEmail(r.email) ? "admin" : "customer",
      signIn: r.providers.map(toMethod).filter((m): m is SignInMethod => m !== null),
      createdAt: new Date(r.createdAt).toISOString(),
      orderCount: r.orderCount,
      totalSpentCents: Number(r.totalSpentCents),
    }))
  } catch (error) {
    console.error("[accounts] Couldn't read Neon Auth users", error)
    return null
  }
}

/** The sign-in methods on one account; used by settings to decide whether a password exists. */
export async function getSignInMethods(userId: string): Promise<SignInMethod[] | null> {
  try {
    const { rows } = await db().execute(sql`select distinct "providerId" from neon_auth.account where "userId" = ${userId}`)
    return (rows as { providerId: string }[]).map((r) => toMethod(r.providerId)).filter((m): m is SignInMethod => m !== null)
  } catch (error) {
    console.error("[accounts] Couldn't read sign-in methods", error)
    return null
  }
}
