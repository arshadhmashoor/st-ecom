import { ExternalLinkIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { CategoryDialog, DeleteCategoryButton } from "@/components/admin/category-actions"
import { getCategoryRows } from "@/server/queries/admin"

export const metadata: Metadata = { title: "Categories" }

export default async function AdminCategoriesPage() {
  const departments = await getCategoryRows()
  const parents = departments.map((d) => ({ slug: d.slug, name: d.name }))
  const subCount = departments.reduce((s, d) => s + d.children.length, 0)

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description={`${departments.length} departments and ${subCount} categories. A category with products can't be deleted.`}
        actions={<CategoryDialog parents={parents} />}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {departments.map((d) => (
          <section key={d.slug} className="rounded-2xl border border-border bg-card">
            <header className="flex items-start justify-between gap-3 border-b border-border p-5">
              <div className="min-w-0 space-y-1">
                <h2 className="flex flex-wrap items-baseline gap-x-2 font-sans text-base font-semibold">
                  {d.name}
                  <span className="text-sm font-normal text-muted-foreground">
                    {d.productCount} {d.productCount === 1 ? "product" : "products"}
                  </span>
                </h2>
                <p className="text-sm text-muted-foreground">{d.description}</p>
              </div>
              <div className="flex shrink-0 items-center">
                <Link
                  href={`/category/${d.slug}`}
                  target="_blank"
                  aria-label={`View ${d.name} in the store`}
                  className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <ExternalLinkIcon className="size-4" />
                </Link>
                <CategoryDialog parents={parents} category={{ name: d.name, slug: d.slug, description: d.description }} />
              </div>
            </header>
            <ul className="divide-y divide-border">
              {d.children.map((c) => (
                <li key={c.slug} className="flex items-center gap-3 px-5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{c.name}</p>
                    <p className="text-xs text-muted-foreground">/category/{c.slug}</p>
                  </div>
                  <span className="w-20 text-right text-sm text-muted-foreground tabular-nums">
                    {c.productCount} {c.productCount === 1 ? "product" : "products"}
                  </span>
                  <div className="flex items-center">
                    <CategoryDialog parents={parents} category={{ name: c.name, slug: c.slug, parent: d.slug }} />
                    <DeleteCategoryButton name={c.name} productCount={c.productCount} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
