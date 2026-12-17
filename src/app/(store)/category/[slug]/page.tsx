import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { CatalogResults, CatalogSkeleton } from "@/components/catalog/catalog-results"
import { Breadcrumbs } from "@/components/store/page-header"
import { allCategorySlugs, findCategory } from "@/lib/categories"
import { departmentImages } from "@/lib/mock/catalog"
import { cn } from "@/lib/utils"
import { getDepartmentCounts } from "@/server/queries/catalog"

export function generateStaticParams() {
  return allCategorySlugs.map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const match = findCategory((await params).slug)
  if (!match) return {}
  const name = match.sub?.name ?? match.department.name
  return {
    title: name,
    description: match.sub ? `${name} from our ${match.department.name} department.` : match.department.description,
    openGraph: { images: [departmentImages[match.department.slug]] },
  }
}

export default function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="container-page pt-8 pb-24 sm:pt-10">
          <div className="h-4 w-48 animate-pulse rounded bg-secondary" />
          <div className="mt-6 mb-8 h-48 animate-pulse rounded-3xl bg-secondary" />
          <CatalogSkeleton />
        </div>
      }
    >
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function CategoryContent({ params, searchParams }: Pick<PageProps<"/category/[slug]">, "params" | "searchParams">) {
  const { slug } = await params
  const match = findCategory(slug)
  if (!match) notFound()

  const { department, sub } = match
  const counts = await getDepartmentCounts()
  const title = sub?.name ?? department.name

  return (
    <>
      <header className="container-page pt-8 pb-8 sm:pt-10">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Shop", href: "/shop" },
            ...(sub ? [{ label: department.name, href: `/category/${department.slug}` }, { label: sub.name }] : [{ label: department.name }]),
          ]}
        />
        <div className="mt-6 grid items-center gap-8 overflow-hidden rounded-3xl bg-secondary md:grid-cols-[1fr_18rem]">
          <div className="space-y-3 p-7 sm:p-10">
            <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">
              {sub ? department.name : "Department"}
            </p>
            <h1 className="text-4xl text-balance sm:text-5xl">{title}</h1>
            <p className="max-w-xl text-muted-foreground">
              {sub ? `Browse ${sub.name.toLowerCase()} from brands we trust, all quality checked.` : department.description}
            </p>
          </div>
          <div className="relative hidden aspect-square md:block">
            <Image src={departmentImages[department.slug]} alt="" fill sizes="18rem" className="object-cover" loading="eager" />
          </div>
        </div>

        <nav aria-label={`${department.name} categories`} className="mt-6">
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {[{ slug: department.slug, name: "All" }, ...department.children].map((c) => {
              const active = c.slug === slug
              const n = counts[c.slug] ?? 0
              return (
                <li key={c.slug} className="shrink-0">
                  <Link
                    href={`/category/${c.slug}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card hover:border-brand/50 hover:text-brand",
                      n === 0 && !active && "text-muted-foreground"
                    )}
                  >
                    {c.name}
                    <span className={cn("text-xs", active ? "text-primary-foreground/70" : "text-muted-foreground")}>{n}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </header>
      <div className="container-page pb-24">
        <Suspense fallback={<CatalogSkeleton />}>
          <CatalogResults searchParams={searchParams} basePath={`/category/${slug}`} category={slug} />
        </Suspense>
      </div>
    </>
  )
}
