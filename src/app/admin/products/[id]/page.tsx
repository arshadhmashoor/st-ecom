import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ProductForm } from "@/components/admin/product-form"
import { getAdminProduct, getAdminProductIds } from "@/server/queries/admin"

export const metadata: Metadata = { title: "Edit product" }

export async function generateStaticParams() {
  return (await getAdminProductIds()).map((id) => ({ id }))
}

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
  return <ProductForm product={product} />
}
