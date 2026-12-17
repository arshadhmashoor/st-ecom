import { PlusIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { ProductsTable } from "@/components/admin/products-table"
import { Button } from "@/components/ui/button"
import { getAdminProducts } from "@/server/queries/admin"

export const metadata: Metadata = { title: "Products" }

export default async function AdminProductsPage() {
  const rows = await getAdminProducts()
  return (
    <>
      <AdminPageHeader
        title="Products"
        description="Everything in the catalog, including drafts and archived items."
        actions={
          <Button asChild>
            <Link href="/admin/products/new">
              <PlusIcon data-icon="inline-start" />
              Add product
            </Link>
          </Button>
        }
      />
      <ProductsTable rows={rows} />
    </>
  )
}
