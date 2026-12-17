import { SearchIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { PageLinks } from "@/components/admin/page-links"
import { OrderStatusBadge } from "@/components/orders/order-parts"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDateTime } from "@/lib/format"
import { formatPrice } from "@/lib/money"
import { orderStatusLabel } from "@/lib/orders"
import type { OrderStatus } from "@/lib/types"
import { cn } from "@/lib/utils"
import { listOrders } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Orders" }

const tabs: (OrderStatus | "all")[] = ["all", "paid", "processing", "shipped", "delivered", "pending", "cancelled", "partially_refunded", "refunded"]
const tabLabel = (s: OrderStatus | "all") => (s === "all" ? "All" : s === "paid" ? "To fulfil" : orderStatusLabel[s])

function query(status: string, q: string, page: number) {
  const p = new URLSearchParams()
  if (status !== "all") p.set("status", status)
  if (q) p.set("q", q)
  if (page > 1) p.set("page", String(page))
  const s = p.toString()
  return `/admin/orders${s ? `?${s}` : ""}`
}

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <AdminPageHeader title="Orders" description="Every order, newest first. Paid orders are waiting for you to fulfil them." />
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-2xl bg-secondary" />}>
        <OrdersResults searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function OrdersResults({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  const sp = await searchParams
  const rawStatus = typeof sp.status === "string" ? sp.status : "all"
  const status = (tabs as string[]).includes(rawStatus) ? (rawStatus as OrderStatus | "all") : "all"
  const q = typeof sp.q === "string" ? sp.q.trim() : ""
  const result = await listOrders({ status, q, page: Number(sp.page) || 1 })

  return (
    <div className="space-y-4">
      <nav aria-label="Filter by status" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <ul className="flex w-max gap-1 rounded-xl bg-muted p-1">
          {tabs.map((s) => (
            <li key={s}>
              <Link
                href={query(s, q, 1)}
                aria-current={s === status ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
                  s === status && "bg-card font-medium text-foreground shadow-sm"
                )}
              >
                {tabLabel(s)}
                <span className="text-xs tabular-nums opacity-70">{result.counts[s] ?? 0}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <form action="/admin/orders" className="flex max-w-md gap-2" role="search">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <InputGroup className="h-10">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput name="q" defaultValue={q} placeholder="Order number, name or email" aria-label="Search orders" />
        </InputGroup>
        <Button type="submit" variant="outline" className="h-10">
          Search
        </Button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {result.items.length ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Order</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((o) => {
                const units = o.items.reduce((s, i) => s + i.quantity, 0)
                return (
                  <TableRow key={o.id} className="relative">
                    <TableCell>
                      <Link href={`/admin/orders/${o.id}`} className="font-medium after:absolute after:inset-0 hover:underline">
                        {o.orderNumber}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {units} {units === 1 ? "item" : "items"}
                      </p>
                    </TableCell>
                    <TableCell className="hidden text-sm whitespace-nowrap text-muted-foreground md:table-cell">
                      {formatDateTime(o.createdAt)}
                    </TableCell>
                    <TableCell>
                      <p className="max-w-48 truncate text-sm">{o.customerName}</p>
                      <p className="hidden max-w-56 truncate text-xs text-muted-foreground sm:block">{o.email}</p>
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={o.status} />
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatPrice(o.totalCents)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        ) : (
          <Empty className="py-16">
            <EmptyHeader>
              <EmptyTitle>No orders found</EmptyTitle>
              <EmptyDescription>
                {q ? `Nothing matches “${q}”` : "No orders have this status yet."}{" "}
                <Link href="/admin/orders" className="underline underline-offset-4">
                  Show all orders
                </Link>
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>

      <div className="flex flex-col-reverse items-center justify-between gap-3 sm:flex-row">
        <p className="text-sm text-muted-foreground">
          {result.total} {result.total === 1 ? "order" : "orders"}
          {result.pageCount > 1 && ` · page ${result.page} of ${result.pageCount}`}
        </p>
        <PageLinks page={result.page} pageCount={result.pageCount} href={(n) => query(status, q, n)} />
      </div>
    </div>
  )
}
