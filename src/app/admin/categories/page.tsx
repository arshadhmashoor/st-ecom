import { ExternalLinkIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { getCategoryRows } from "@/server/queries/admin"

export const metadata: Metadata = { title: "Categories" }

/**
 * The category tree is defined in code (src/config/categories.ts) and mirrored into the database
 * by the seed, so the menus, filters and URLs built from it stay stable. This page shows it with
 * live product counts; products are moved between categories from their own pages.
 */
export default async function AdminCategoriesPage() {
  const departments = await getCategoryRows()
  const subCount = departments.reduce((s, d) => s + d.children.length, 0)

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description={`${departments.length} departments and ${subCount} categories. The tree is set in the store's code so menus and URLs stay stable; product counts are live.`}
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
              </div>
            </header>
            <ul className="divide-y divide-border">
              {d.children.map((c) => (
                <li key={c.slug} className="flex items-center gap-3 px-5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{c.name}</p>
                    <p className="text-xs text-muted-foreground">/category/{c.slug}</p>
                  </div>
                  <span className="w-24 text-right text-sm text-muted-foreground tabular-nums">
                    {c.productCount} {c.productCount === 1 ? "product" : "products"}
                  </span>
                  <Link
                    href={`/category/${c.slug}`}
                    target="_blank"
                    aria-label={`View ${c.name} in the store`}
                    className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <ExternalLinkIcon className="size-4" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
