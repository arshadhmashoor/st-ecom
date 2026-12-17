import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ProductForm } from "@/components/admin/product-form"
import { getAdminProduct } from "@/server/queries/admin"

export const metadata: Metadata = { title: "Edit product" }

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<div className="h-[48rem] animate-pulse rounded-2xl bg-secondary" />}>
      <EditProduct params={params} />
    </Suspense>
  )
}

async function EditProduct({ params }: Pick<PageProps<"/admin/products/[id]">, "params">) {
  const { id } = await params
  const product = await getAdminProduct(id)
  if (!product) notFound()
  // Keyed by the save time so the form starts fresh from the stored product after each save.
  return <ProductForm key={product.updatedAt} product={product} />
}
