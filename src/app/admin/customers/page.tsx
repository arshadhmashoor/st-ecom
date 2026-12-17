import type { Metadata } from "next"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { CustomersTable } from "@/components/admin/customers-table"
import { listCustomers } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Customers" }

export default async function AdminCustomersPage() {
  const rows = await listCustomers()
  return (
    <>
      <AdminPageHeader
        title="Customers"
        description="People with an account. Guest orders are listed under Orders only. Spend is net of refunds."
      />
      <CustomersTable rows={rows} />
    </>
  )
}
