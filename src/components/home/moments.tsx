import { ArrowRightIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { SectionHeading } from "@/components/store/section-heading"
import { moments } from "@/lib/mock/catalog"

export function Moments() {
  return (
    <section className="container-page py-16 sm:py-20">
      <SectionHeading eyebrow="Shop by moment" title="Made for every part of your day" />
      <ul className="mt-10 grid gap-5 md:grid-cols-3 lg:gap-6">
        {moments.map((m) => (
          <li key={m.title}>
            <Link
              href={m.href}
              className="group relative isolate flex aspect-[4/3] items-end overflow-hidden rounded-2xl ring-1 ring-border/60"
            >
              <Image
                src={m.image}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="-z-10 object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/60 via-black/10 to-transparent" />
              <div className="flex w-full items-end justify-between gap-3 p-5 text-white">
                <div>
                  <p className="text-xs tracking-[0.18em] text-white/80 uppercase">{m.caption}</p>
                  <p className="mt-1 font-heading text-2xl">{m.title}</p>
                </div>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-foreground transition group-hover:bg-white">
                  <ArrowRightIcon className="size-4" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
