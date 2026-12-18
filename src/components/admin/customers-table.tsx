"use client"

import { SearchIcon, ShieldIcon } from "lucide-react"
import { useMemo, useState } from "react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDate, initials } from "@/lib/format"
import { formatPrice } from "@/lib/money"
import type { CustomerRow } from "@/server/queries/orders"

const PAGE = 15
const sorts = {
  spent: { label: "Most spent", fn: (a: CustomerRow, b: CustomerRow) => b.totalSpentCents - a.totalSpentCents },
  orders: { label: "Most orders", fn: (a: CustomerRow, b: CustomerRow) => b.orderCount - a.orderCount },
  recent: { label: "Newest", fn: (a: CustomerRow, b: CustomerRow) => b.createdAt.localeCompare(a.createdAt) },
  name: { label: "Name", fn: (a: CustomerRow, b: CustomerRow) => a.name.localeCompare(b.name) },
}

export function CustomersTable({ rows }: { rows: CustomerRow[] }) {
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<keyof typeof sorts>("spent")
  const [page, setPage] = useState(0)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows
      .filter((c) => !q || `${c.name} ${c.email} ${c.city} ${c.state}`.toLowerCase().includes(q))
      .sort(sorts[sort].fn)
  }, [rows, query, sort])

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE))
  const current = Math.min(page, pageCount - 1)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <InputGroup className="h-10 sm:max-w-sm">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => (setQuery(e.target.value), setPage(0))}
            placeholder="Name, email or city"
            aria-label="Search customers"
          />
        </InputGroup>
        <Select value={sort} onValueChange={(v) => (setSort(v as keyof typeof sorts), setPage(0))}>
          <SelectTrigger className="h-10 sm:w-44" aria-label="Sort customers">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(sorts).map(([k, s]) => (
              <SelectItem key={k} value={k}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Customer</TableHead>
              <TableHead className="hidden md:table-cell">Location</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Spent</TableHead>
              <TableHead className="hidden lg:table-cell">Last order</TableHead>
              <TableHead className="hidden xl:table-cell">Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.slice(current * PAGE, (current + 1) * PAGE).map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="size-9">
                      <AvatarFallback className="bg-secondary text-xs">{initials(c.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-medium">
                        <span className="max-w-48 truncate">{c.name}</span>
                        {c.role === "admin" && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-brand/10 px-1.5 py-px text-[0.65rem] font-medium text-brand">
                            <ShieldIcon className="size-2.5" aria-hidden />
                            Admin
                          </span>
                        )}
                      </p>
                      <p className="max-w-56 truncate text-xs text-muted-foreground">{c.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                  {/* City, then the district when it isn't simply the same name (e.g. "Nugegoda, Colombo"). */}
                  {[c.city, c.state].filter((v, i, all) => v && !(i === 1 && all[0]?.startsWith(v))).join(", ")}
                </TableCell>
                <TableCell className="text-right tabular-nums">{c.orderCount}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">{formatPrice(c.totalSpentCents)}</TableCell>
                <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">
                  {c.lastOrderAt ? formatDate(c.lastOrderAt) : "No orders yet"}
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground xl:table-cell">{formatDate(c.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {visible.length === 0 && (
          <Empty className="py-14">
            <EmptyHeader>
              <EmptyTitle>No customers match</EmptyTitle>
              <EmptyDescription>Try a different name, email or city.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>
          {visible.length} {visible.length === 1 ? "customer" : "customers"}
          {pageCount > 1 && ` · page ${current + 1} of ${pageCount}`}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={current >= pageCount - 1} onClick={() => setPage(current + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
