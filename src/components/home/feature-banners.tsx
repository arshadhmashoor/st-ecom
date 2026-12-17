import { ArrowRightIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { featureBanners } from "@/lib/mock/catalog"

export function FeatureBanners() {
  return (
    <section aria-label="Featured collections" className="container-page grid gap-5 md:grid-cols-2 lg:gap-6">
      {featureBanners.map((b) => (
        <article
          key={b.title}
          className="group relative isolate flex min-h-72 overflow-hidden rounded-2xl ring-1 ring-border/60 sm:min-h-80"
        >
          <Image
            src={b.image}
            alt=""
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="-z-10 object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-background/95 from-10% via-background/80 via-50% to-background/30 to-90% md:via-background/65 md:via-45% md:to-transparent md:to-80%" />
          <div className="flex max-w-[17rem] flex-col justify-center gap-3 p-7 sm:p-9">
            <p className="text-[0.7rem] font-medium tracking-[0.22em] text-brand uppercase">{b.eyebrow}</p>
            <h3 className="text-2xl leading-tight sm:text-3xl">{b.title}</h3>
            <p className="text-sm text-muted-foreground">{b.body}</p>
            <Button size="sm" className="mt-2 w-fit" asChild>
              <Link href={b.href}>
                {b.cta} <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
          </div>
        </article>
      ))}
    </section>
  )
}
