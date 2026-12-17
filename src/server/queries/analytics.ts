import "server-only"

import { and, asc, eq, lte, sql } from "drizzle-orm"

import { categoryTree } from "@/config/categories"
import { db, schema } from "@/db"
import { requireAdmin } from "@/lib/auth/session"
import { PAID_STATUSES } from "@/lib/orders"
import { LOW_STOCK_THRESHOLD } from "@/lib/product"
import { getRecentOrders } from "@/server/queries/orders"

export type DailyPoint = { date: string; revenueCents: number; orders: number }

export type Kpis = {
  revenueCents: number
  orders: number
  aovCents: number
  newCustomers: number
}

export type RangeSummary = {
  days: number
  current: Kpis
  /** The same-length period before; null when the store's orders don't reach back that far. */
  previous: Kpis | null
  topProducts: { id: string; name: string; image: string; units: number; revenueCents: number }[]
  departments: { slug: string; name: string; revenueCents: number }[]
}

const RANGES = [7, 30, 90] as const
const CHART_DAYS = 90

/**
 * Revenue is what was paid minus refunds; an order counts once it is paid (PAID_STATUSES).
 * A new customer is one whose first paid order falls in the period (accounts and guests alike,
 * matched by email). Every number below is aggregated in Postgres.
 */
const paidList = sql.raw(PAID_STATUSES.map((s) => `'${s}'`).join(", "))
const paidOrders = sql`
  select created_at, total_cents - refunded_cents as net, lower(email) as who
  from orders where status in (${paidList})
`

/** "In the window from `from` days ago up to `to` days ago", for a timestamp column. */
const between = (column: string, from: number, to: number) =>
  sql.raw(`${column} > now() - interval '${from} days' and ${column} <= now() - interval '${to} days'`)

async function kpiTable() {
  const windows = RANGES.flatMap((d) => [
    { key: `c${d}`, from: d, to: 0 },
    { key: `p${d}`, from: d * 2, to: d },
  ])
  const columns = sql.join(
    windows.map(
      ({ key, from, to }) => sql`
        (select count(*) from paid where ${between("created_at", from, to)})::int as ${sql.raw(`${key}_orders`)},
        (select coalesce(sum(net), 0) from paid where ${between("created_at", from, to)})::bigint as ${sql.raw(`${key}_revenue`)},
        (select count(*) from firsts where ${between("first_at", from, to)})::int as ${sql.raw(`${key}_new`)}`
    ),
    sql`,`
  )
  const { rows } = await db().execute(sql`
    with paid as (${paidOrders}),
         firsts as (select who, min(created_at) as first_at from paid group by who)
    select ${columns}, (select min(created_at) from paid) as earliest
  `)
  return rows[0] as Record<string, string | number | null>
}

async function dailySeries(): Promise<DailyPoint[]> {
  const { rows } = await db().execute(sql`
    with paid as (${paidOrders})
    select to_char(d, 'YYYY-MM-DD') as date,
           coalesce(sum(p.net), 0)::bigint as revenue,
           count(p.created_at)::int as orders
    from generate_series((now() at time zone 'UTC')::date - ${sql.raw(String(CHART_DAYS - 1))},
                         (now() at time zone 'UTC')::date, interval '1 day') as d
    left join paid p on (p.created_at at time zone 'UTC')::date = d::date
    group by d
    order by d
  `)
  return (rows as { date: string; revenue: string | number; orders: number }[]).map((r) => ({
    date: r.date,
    revenueCents: Number(r.revenue),
    orders: r.orders,
  }))
}

type ProductSales = { id: string; name: string; image: string; department: string | null } & Record<
  `units${number}` | `revenue${number}`,
  number
>

async function productSales(): Promise<ProductSales[]> {
  const perRange = sql.join(
    RANGES.map(
      (d) => sql`
        coalesce(sum(i.quantity) filter (where ${between("o.created_at", d, 0)}), 0)::int as ${sql.raw(`units${d}`)},
        coalesce(sum(i.quantity * i.unit_price_cents) filter (where ${between("o.created_at", d, 0)}), 0)::bigint as ${sql.raw(`revenue${d}`)}`
    ),
    sql`,`
  )
  const { rows } = await db().execute(sql`
    select i.product_id as id, max(i.product_name) as name, max(i.image_url) as image,
           coalesce(dep.slug, c.slug) as department, ${perRange}
    from order_items i
    join orders o on o.id = i.order_id
    left join products p on p.id = i.product_id
    left join categories c on c.id = p.category_id
    left join categories dep on dep.id = c.parent_id
    where o.status in (${paidList})
      and o.created_at > now() - interval '${sql.raw(String(Math.max(...RANGES)))} days'
      and i.product_id is not null
    group by i.product_id, coalesce(dep.slug, c.slug)
  `)
  return (rows as Record<string, unknown>[]).map((r) => {
    const out: Record<string, unknown> = { ...r }
    for (const d of RANGES) out[`revenue${d}`] = Number(r[`revenue${d}`])
    return out as ProductSales
  })
}

async function lowStockVariants() {
  const firstImage = sql<string>`(select m.url from product_media m where m.product_id = ${schema.products.id} order by m.sort_order limit 1)`
  return db()
    .select({
      productId: schema.products.id,
      name: schema.products.name,
      variant: schema.productVariants.name,
      sku: schema.productVariants.sku,
      stock: schema.productVariants.stock,
      image: sql<string>`coalesce(${firstImage}, '')`,
    })
    .from(schema.productVariants)
    .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
    .where(and(eq(schema.products.status, "active"), lte(schema.productVariants.stock, LOW_STOCK_THRESHOLD)))
    .orderBy(asc(schema.productVariants.stock), asc(schema.products.name))
}

export async function getDashboard() {
  await requireAdmin()
  const [kpi, daily, sales, atRisk, recentOrders] = await Promise.all([
    kpiTable(),
    dailySeries(),
    productSales(),
    lowStockVariants(),
    getRecentOrders(6),
  ])

  const earliest = kpi.earliest ? Date.parse(String(kpi.earliest)) : Date.now()
  const kpis = (key: string): Kpis => {
    const revenueCents = Number(kpi[`${key}_revenue`])
    const orders = Number(kpi[`${key}_orders`])
    return {
      revenueCents,
      orders,
      aovCents: orders ? Math.round(revenueCents / orders) : 0,
      newCustomers: Number(kpi[`${key}_new`]),
    }
  }

  const ranges: RangeSummary[] = RANGES.map((days) => {
    const byDepartment = new Map<string, number>()
    for (const s of sales) {
      if (s.department) byDepartment.set(s.department, (byDepartment.get(s.department) ?? 0) + s[`revenue${days}`])
    }
    // A previous period only counts if the store already had orders when it started.
    const hasPrevious = earliest <= Date.now() - days * 2 * 86_400_000
    return {
      days,
      current: kpis(`c${days}`),
      previous: hasPrevious ? kpis(`p${days}`) : null,
      topProducts: sales
        .filter((s) => s[`units${days}`] > 0)
        .sort((a, b) => b[`revenue${days}`] - a[`revenue${days}`])
        .slice(0, 5)
        .map((s) => ({ id: s.id, name: s.name, image: s.image, units: s[`units${days}`], revenueCents: s[`revenue${days}`] })),
      departments: categoryTree
        .map((d) => ({ slug: d.slug, name: d.navLabel, revenueCents: byDepartment.get(d.slug) ?? 0 }))
        .sort((a, b) => b.revenueCents - a.revenueCents),
    }
  })

  const soldOut = atRisk.filter((v) => v.stock === 0)
  const runningLow = atRisk.filter((v) => v.stock > 0)
  // Up to three of each, so a long sold-out list doesn't hide what's about to run out.
  const lowStock = [...soldOut.slice(0, 3), ...runningLow.slice(0, 6 - Math.min(3, soldOut.length))]

  return {
    daily,
    ranges,
    lowStock,
    lowStockSummary: { soldOut: soldOut.length, runningLow: runningLow.length },
    recentOrders,
  }
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>
