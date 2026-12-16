import { ArrowRightIcon, RotateCcwIcon, ShieldCheckIcon, TruckIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { siteConfig } from "@/config/site"

const categories = [
  { name: "Home & Living", href: "/category/home-living", tone: "from-[oklch(0.9_0.03_70)]" },
  { name: "Beauty", href: "/category/beauty", tone: "from-[oklch(0.9_0.035_20)]" },
  { name: "Tech Accessories", href: "/category/tech-accessories", tone: "from-[oklch(0.88_0.02_230)]" },
  { name: "Accessories", href: "/category/accessories", tone: "from-[oklch(0.88_0.03_110)]" },
]

const perks = [
  { icon: TruckIcon, title: "Free shipping over $100", body: "Fast, tracked delivery across the US." },
  { icon: RotateCcwIcon, title: "30-day returns", body: "Changed your mind? We make it easy." },
  { icon: ShieldCheckIcon, title: "Secure checkout", body: "Payments handled by Stripe." },
]

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_70%_20%,oklch(0.9_0.04_70/0.55),transparent_70%)] dark:bg-[radial-gradient(60%_60%_at_70%_20%,oklch(0.35_0.04_60/0.5),transparent_70%)]"
        />
        <div className="container-page relative grid min-h-[72vh] items-center gap-12 py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-8">
            <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">
              The Winter Edit
            </p>
            <h1 className="text-5xl leading-[1.05] font-normal text-balance sm:text-6xl lg:text-7xl">
              {siteConfig.tagline}.
            </h1>
            <p className="max-w-lg text-lg text-muted-foreground">
              Thoughtfully designed home goods, beauty rituals, tech essentials and gifts — chosen
              to be used and loved for years.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" className="h-11 px-6" asChild>
                <Link href="/shop">
                  Shop the collection <ArrowRightIcon data-icon="inline-end" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-11 px-6" asChild>
                <Link href="/category/gifts">Find a gift</Link>
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {categories.map((c, i) => (
              <Link
                key={c.href}
                href={c.href}
                className={`group relative flex aspect-[4/5] items-end overflow-hidden rounded-2xl bg-gradient-to-br ${c.tone} to-secondary p-5 ring-1 ring-border/60 transition-transform hover:-translate-y-1 ${i % 2 ? "translate-y-8" : ""}`}
              >
                <span className="font-heading text-xl">{c.name}</span>
                <ArrowRightIcon className="absolute top-5 right-5 size-4 opacity-0 transition-opacity group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border/60 bg-secondary/40">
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
    </>
  )
}
