import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { InventoryTable, type InventoryFilter } from "@/components/admin/inventory-table"
import { getInventory } from "@/server/queries/admin"

export const metadata: Metadata = { title: "Inventory" }

export default function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  return (
    <>
      <AdminPageHeader
        title="Inventory"
        description="Stock per variant. Every change is logged as an adjustment, so counts can be traced."
      />
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-2xl bg-secondary" />}>
        <Inventory searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function Inventory({ searchParams }: Pick<PageProps<"/admin/inventory">, "searchParams">) {
  const [{ filter }, rows] = await Promise.all([searchParams, getInventory()])
  const initial: InventoryFilter = filter === "low" || filter === "out" ? filter : "all"
  return <InventoryTable rows={rows} initialFilter={initial} />
}
