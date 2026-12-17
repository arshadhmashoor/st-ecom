"use client"

import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "lucide-react"
import Image from "next/image"
import { useState, type ReactNode } from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatDate, formatNumber, formatShortDate } from "@/lib/format"
import { formatAxisPrice, formatWholePrice } from "@/lib/money"
import { cn } from "@/lib/utils"
import type { DailyPoint, Kpis, RangeSummary } from "@/server/queries/analytics"

const chartConfig = { revenue: { label: "Revenue", color: "var(--chart-1)" } } satisfies ChartConfig

type Point = DailyPoint & { revenue: number }

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-border bg-card p-5 md:p-6", className)}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-sans text-base font-semibold">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function Delta({ current, previous, days }: { current: number; previous: number | undefined; days: number }) {
  if (previous === undefined) {
    return <p className="text-xs text-muted-foreground">No earlier data to compare</p>
  }
  const change = previous === 0 ? (current === 0 ? 0 : 1) : (current - previous) / previous
  const flat = Math.abs(change) < 0.0005
  const up = change > 0
  const Icon = flat ? MinusIcon : up ? ArrowUpRightIcon : ArrowDownRightIcon
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
      <span
        className={cn(
          "inline-flex items-center gap-0.5 font-medium",
          flat ? "text-foreground" : up ? "text-success" : "text-destructive"
        )}
      >
        <Icon className="size-3.5" aria-hidden />
        <span className="sr-only">{flat ? "No change" : up ? "Up" : "Down"}</span>
        {flat ? "0%" : `${up ? "+" : ""}${(change * 100).toFixed(1)}%`}
      </span>
      vs previous {days} days
    </p>
  )
}

function KpiTile({
  label,
  value,
  current,
  previous,
  days,
}: {
  label: string
  value: string
  current: number
  previous: number | undefined
  days: number
}) {
  return (
    <div className="min-w-0 space-y-2 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-sans text-2xl font-semibold tracking-tight sm:text-3xl">{value}</p>
      <Delta current={current} previous={previous} days={days} />
    </div>
  )
}

function RevenueTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="min-w-36 rounded-lg border border-border bg-popover px-3 py-2.5 text-xs shadow-lg">
      <p className="text-muted-foreground">{formatDate(p.date)}</p>
      <p className="mt-1.5 flex items-center gap-2">
        <span aria-hidden className="h-0.5 w-3 rounded-full bg-chart-1" />
        <span className="text-sm font-semibold tabular-nums">{formatWholePrice(p.revenueCents)}</span>
        <span className="text-muted-foreground">revenue</span>
      </p>
      <p className="mt-1 pl-5 text-muted-foreground">
        <span className="font-medium text-foreground tabular-nums">{p.orders}</span> {p.orders === 1 ? "order" : "orders"}
      </p>
    </div>
  )
}

function RevenueChart({ points }: { points: Point[] }) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
      <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          minTickGap={32}
          tickFormatter={(d: string) => formatShortDate(d)}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          width={64}
          tickCount={5}
          tickFormatter={(v: number) => formatAxisPrice(v)}
          className="tabular-nums"
        />
        <ChartTooltip cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.4 }} content={<RevenueTooltip />} />
        <Area
          dataKey="revenue"
          type="monotone"
          stroke="var(--color-revenue)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="var(--color-revenue)"
          fillOpacity={0.1}
          dot={false}
          // No draw-in animation: switching the range swaps the data in place instead of replaying it.
          isAnimationActive={false}
          activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--card)", fill: "var(--color-revenue)" }}
        />
      </AreaChart>
    </ChartContainer>
  )
}

function RevenueTable({ points }: { points: Point[] }) {
  return (
    <div className="h-72 overflow-auto rounded-lg border border-border">
      <Table>
        <TableHeader className="sticky top-0 bg-card">
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Orders</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...points].reverse().map((p) => (
            <TableRow key={p.date}>
              <TableCell>{formatDate(p.date)}</TableCell>
              <TableCell className="text-right tabular-nums">{p.orders}</TableCell>
              <TableCell className="text-right tabular-nums">{formatWholePrice(p.revenueCents)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/** Ranked horizontal bars: one hue, largest first, the value printed at each bar's end. */
function RankedBars({ rows }: { rows: { key: string; label: string; valueCents: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.valueCents))
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[minmax(6rem,8rem)_1fr_4.5rem] items-center gap-3 text-sm">
          <span className="truncate">{r.label}</span>
          <span className="h-2.5" aria-hidden>
            {r.valueCents > 0 && (
              <span
                className="block h-full rounded-e-sm bg-chart-1"
                style={{ width: `${Math.max(1, (r.valueCents / max) * 100)}%` }}
              />
            )}
          </span>
          <span className="text-right tabular-nums">{formatWholePrice(r.valueCents)}</span>
        </li>
      ))}
    </ul>
  )
}

const kpiDefs: { key: keyof Kpis; label: string; format: (n: number) => string }[] = [
  { key: "revenueCents", label: "Revenue", format: formatWholePrice },
  { key: "orders", label: "Orders", format: formatNumber },
  { key: "aovCents", label: "Average order value", format: formatWholePrice },
  { key: "newCustomers", label: "New customers", format: formatNumber },
]

export function DashboardView({
  daily,
  ranges,
  children,
}: {
  daily: DailyPoint[]
  ranges: RangeSummary[]
  /** Live panels (low stock, latest orders) that the date range doesn't scope. */
  children: ReactNode
}) {
  const [days, setDays] = useState(30)
  const [view, setView] = useState<"chart" | "table">("chart")
  const range = ranges.find((r) => r.days === days) ?? ranges[1]
  const points: Point[] = daily.slice(-days).map((p) => ({ ...p, revenue: p.revenueCents / 100 }))

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        description="How the store is doing, from paid orders net of refunds."
        actions={
          <ToggleGroup
            type="single"
            variant="outline"
            value={String(days)}
            onValueChange={(v) => v && setDays(Number(v))}
            aria-label="Date range"
          >
            {[7, 30, 90].map((d) => (
              <ToggleGroupItem key={d} value={String(d)} className="px-3.5">
                {d} days
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {kpiDefs.map((k) => (
            <KpiTile
              key={k.key}
              label={k.label}
              value={k.format(range.current[k.key])}
              current={range.current[k.key]}
              previous={range.previous?.[k.key]}
              days={days}
            />
          ))}
        </div>

        <Panel
          title="Revenue"
          description={`Daily, last ${days} days`}
          action={
            <ToggleGroup
              type="single"
              size="sm"
              variant="outline"
              value={view}
              onValueChange={(v) => v && setView(v as "chart" | "table")}
              aria-label="Show revenue as"
            >
              <ToggleGroupItem value="chart" className="px-3">Chart</ToggleGroupItem>
              <ToggleGroupItem value="table" className="px-3">Table</ToggleGroupItem>
            </ToggleGroup>
          }
        >
          {view === "chart" ? <RevenueChart points={points} /> : <RevenueTable points={points} />}
        </Panel>

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Top products" description="By revenue in the period">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Units</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {range.topProducts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Image src={p.image} alt="" width={36} height={36} className="size-9 rounded-md bg-muted object-cover" />
                        <span className="max-w-40 truncate font-medium sm:max-w-56">{p.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{p.units}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatWholePrice(p.revenueCents)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
          <Panel title="Revenue by department" description="Item revenue before shipping and tax">
            <RankedBars rows={range.departments.map((d) => ({ key: d.slug, label: d.name, valueCents: d.revenueCents }))} />
          </Panel>
        </div>

        <div className="pt-4">
          <h2 className="font-sans text-lg font-semibold">Right now</h2>
          <p className="text-sm text-muted-foreground">Live view, not affected by the date range.</p>
        </div>
        {children}
      </div>
    </>
  )
}
