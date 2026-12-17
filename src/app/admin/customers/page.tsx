import { AlertCircleIcon } from "lucide-react"
import type { Metadata } from "next"

import { AccountsTable } from "@/components/admin/accounts-table"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { CustomersTable } from "@/components/admin/customers-table"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { listAccounts } from "@/server/queries/accounts"
import { listCustomers } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Customers" }

export default async function AdminCustomersPage() {
  const [accounts, sample] = await Promise.all([listAccounts(), listCustomers()])
  return (
    <>
      <AdminPageHeader
        title="Customers"
        description="Everyone who has signed up, plus the sample customers behind the demo orders."
      />
      <div className="space-y-10">
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="font-sans text-sm font-semibold tracking-[0.18em] uppercase">Registered accounts</h2>
            {accounts && (
              <Badge variant="secondary" className="tabular-nums">
                {accounts.length}
              </Badge>
            )}
          </div>
          {accounts ? (
            <AccountsTable rows={accounts} />
          ) : (
            <Alert variant="destructive" className="border-destructive/30">
              <AlertCircleIcon />
              <AlertTitle>Couldn&apos;t load accounts</AlertTitle>
              <AlertDescription>The database didn&apos;t respond. Check DATABASE_URL and try again.</AlertDescription>
            </Alert>
          )}
        </section>

        <section className="space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h2 className="font-sans text-sm font-semibold tracking-[0.18em] uppercase">Sample customers</h2>
              <Badge variant="outline" className="font-normal text-muted-foreground">
                Sample data
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Example shoppers behind the sample orders. Guest orders are listed under Orders only. Spend is net of refunds.
            </p>
          </div>
          <CustomersTable rows={sample} />
        </section>
      </div>
    </>
  )
}
