import { ArrowRightIcon, CrownIcon, LockIcon, RotateCcwIcon, TruckIcon } from "lucide-react"
import Link from "next/link"

import { departmentIcons } from "@/components/store/category-icons"
import { Button } from "@/components/ui/button"
import { categoryTree, type DepartmentSlug } from "@/config/categories"

const heroDepartments: DepartmentSlug[] = [
  "phones-tablets",
  "audio",
  "charging-power",
  "cases-protection",
]

const perks = [
  { icon: TruckIcon, title: "Free shipping over $100", body: "Fast, tracked delivery across the US." },
  { icon: RotateCcwIcon, title: "30-day returns", body: "Changed your mind? We make it easy." },
  { icon: LockIcon, title: "Secure checkout", body: "Payments handled by Stripe." },
]

export default function HomePage() {
  const featured = heroDepartments.map((slug) => categoryTree.find((c) => c.slug === slug)!)

  return (
    <>
      {/* Hero: royal black with gold, continuing the header. */}
      <section className="dark relative overflow-hidden bg-background text-foreground">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_65%_at_72%_35%,oklch(0.82_0.13_85/0.16),transparent_70%)]"
        />
        <div className="container-page relative grid items-center gap-12 py-16 sm:py-20 lg:min-h-[min(70vh,46rem)] lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-8">
            <p className="flex items-center gap-2 text-[0.68rem] font-medium tracking-[0.16em] text-brand uppercase sm:gap-2.5 sm:text-xs sm:tracking-[0.25em]">
              <CrownIcon className="size-4" strokeWidth={1.5} />
              Phones · Audio · Power · Protection
            </p>
            <h1 className="text-5xl leading-[1.05] font-normal text-balance sm:text-6xl lg:text-7xl">
              Royal quality for <span className="text-gold">every device.</span>
            </h1>
            <p className="max-w-lg text-lg text-muted-foreground">
              Smartphones, earbuds, headphones, speakers, chargers, power banks, cases and tempered
              glass: hand-picked, tested and backed by 30-day returns.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" className="h-11 px-6" asChild>
                <Link href="/shop">
                  Shop all <ArrowRightIcon data-icon="inline-end" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-11 px-6" asChild>
                <Link href="/category/phones-tablets">Shop phones</Link>
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {featured.map((c, i) => {
              const Icon = departmentIcons[c.slug]
              return (
                <Link
                  key={c.slug}
                  href={`/category/${c.slug}`}
                  className={`group relative flex aspect-4/5 flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-br from-card to-secondary p-5 ring-1 ring-brand/15 transition hover:-translate-y-1 hover:ring-brand/50 ${i % 2 ? "translate-y-8" : ""}`}
                >
                  <Icon className="size-8 text-brand" strokeWidth={1.25} />
                  <div className="space-y-1.5">
                    <span className="block font-heading text-xl">{c.name}</span>
                    <span className="line-clamp-2 block text-xs text-muted-foreground">
                      {c.children
                        .slice(0, 3)
                        .map((s) => s.name)
                        .join(" · ")}
                    </span>
                  </div>
                  <ArrowRightIcon className="absolute top-5 right-5 size-4 text-brand opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <section className="border-b border-border/60 bg-secondary/40">
        <div className="container-page grid gap-8 py-10 sm:grid-cols-3">
          {perks.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex items-start gap-4">
              <Icon className="mt-0.5 size-5 text-brand" />
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">
              Shop by department
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Everything your phone needs</h2>
          </div>
          <Link
            href="/shop"
            className="hidden items-center gap-1.5 text-sm font-medium transition-colors hover:text-brand sm:inline-flex"
          >
            View all <ArrowRightIcon className="size-4" />
          </Link>
        </div>
        <ul className="mt-10 grid grid-cols-4 gap-x-3 gap-y-8 lg:grid-cols-8">
          {categoryTree.map((c) => {
            const Icon = departmentIcons[c.slug]
            return (
              <li key={c.slug}>
                <Link
                  href={`/category/${c.slug}`}
                  className="group flex flex-col items-center gap-3 text-center"
                >
                  <span className="flex aspect-square w-full max-w-24 items-center justify-center rounded-full bg-secondary ring-1 ring-border transition group-hover:-translate-y-0.5 group-hover:ring-brand/60">
                    <Icon
                      className="size-7 text-foreground/75 transition-colors group-hover:text-brand"
                      strokeWidth={1.4}
                    />
                  </span>
                  <span className="text-xs leading-tight font-medium sm:text-sm">{c.navLabel}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
