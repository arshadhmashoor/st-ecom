import type { Metadata } from "next"
import { Suspense } from "react"

import { ProductForm } from "@/components/admin/product-form"

export const metadata: Metadata = { title: "New product" }

export default function NewProductPage() {
  // The variant and spec rows get random ids (react-hook-form's useFieldArray) as they render,
  // so the form renders per visit rather than in the prerendered shell.
  return (
    <Suspense fallback={<div className="h-[48rem] animate-pulse rounded-2xl bg-secondary" />}>
      <ProductForm />
    </Suspense>
  )
}
