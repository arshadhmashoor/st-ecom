import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Suspense } from "react"

import { CatalogResults, CatalogSkeleton } from "@/components/catalog/catalog-results"
import { PageHeader } from "@/components/store/page-header"
import { categoryTree } from "@/config/categories"
import { departmentImages } from "@/lib/mock/catalog"

export const metadata: Metadata = {
  title: "Shop all",
  description: "Phones, chargers, cases, earbuds and more: browse every product at Ceylon Royal Mobile.",
}

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <>
      <PageHeader
        crumbs={[{ label: "Home", href: "/" }, { label: "Shop all" }]}
        eyebrow="The collection"
        title="Shop all"
        description="Every phone and accessory we stock, chosen to look as good as it works."
      >
        <ul className="-mx-4 mt-8 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {categoryTree.map((d) => (
            <li key={d.slug} className="shrink-0">
              <Link
                href={`/category/${d.slug}`}
                className="flex items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pr-4 pl-1.5 text-sm transition-colors hover:border-brand/50 hover:text-brand"
              >
                <span className="relative size-8 overflow-hidden rounded-full bg-secondary">
                  <Image src={departmentImages[d.slug]} alt="" fill sizes="32px" className="object-cover" />
                </span>
                {d.navLabel}
              </Link>
            </li>
          ))}
        </ul>
      </PageHeader>
      <div className="container-page pb-24">
        <Suspense fallback={<CatalogSkeleton />}>
          <CatalogResults searchParams={searchParams} basePath="/shop" />
        </Suspense>
      </div>
    </>
  )
}
