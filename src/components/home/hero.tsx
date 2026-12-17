import { ArrowRightIcon, CrownIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { heroImage } from "@/lib/mock/catalog"

const stats = [
  { value: "12k+", label: "Happy customers" },
  { value: "4.8★", label: "Average rating" },
  { value: "30-day", label: "Easy returns" },
]

/** Full-bleed lifestyle hero. Desktop: copy over an ivory fade. Mobile: image above the copy. */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden lg:min-h-[min(80vh,46rem)]">
      <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:absolute lg:inset-0 lg:aspect-auto">
        <Image
          src={heroImage}
          alt="A wooden desk with a laptop on a stand, a white keyboard, headphones and plants"
          fill
          preload
          sizes="100vw"
          className="object-cover object-[70%_center]"
        />
        <div
          aria-hidden
          className="absolute inset-0 hidden bg-linear-to-r from-background via-background/80 to-transparent lg:block lg:w-[70%]"
        />
      </div>

      <div className="container-page relative flex items-center py-10 sm:py-14 lg:min-h-[min(80vh,46rem)] lg:py-20">
        <div className="max-w-xl space-y-7">
          <p className="flex items-center gap-2 text-xs font-medium tracking-[0.25em] text-brand uppercase">
            <CrownIcon className="size-4" strokeWidth={1.5} />
            The Ceylon Royal collection
          </p>
          <h1 className="text-[2.75rem] leading-[1.05] font-normal text-balance sm:text-6xl lg:text-7xl">
            Royal quality for <span className="text-brand italic">every device.</span>
          </h1>
          <p className="max-w-md text-lg text-muted-foreground">
            Chargers, earbuds, cases and desk essentials in warm, natural materials, chosen to look
            as good as they work.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" className="h-12 px-7" asChild>
              <Link href="/shop">
                Shop the collection <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 bg-card/60 px-7" asChild>
              <Link href="#departments">Browse departments</Link>
            </Button>
          </div>
          <dl className="flex gap-x-4 pt-2 sm:gap-x-8">
            {stats.map((s, i) => (
              <div key={s.label} className={i > 0 ? "border-l border-border pl-4 sm:pl-8" : undefined}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-heading text-xl whitespace-nowrap sm:text-2xl">{s.value}</dd>
                <dd className="text-xs text-muted-foreground">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
