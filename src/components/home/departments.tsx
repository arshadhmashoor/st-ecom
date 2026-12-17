import Image from "next/image"
import Link from "next/link"

import { SectionHeading } from "@/components/store/section-heading"
import { categoryTree } from "@/config/categories"
import { departmentImages } from "@/lib/mock/catalog"

/** Round photo tiles, one per department. Scrolls sideways on phones, one row of 8 on desktop. */
export function Departments() {
  return (
    <section id="departments" className="container-page scroll-mt-28 py-16 sm:py-20">
      <SectionHeading eyebrow="Shop by department" title="Find the right gear" href="/shop" />
      <ul className="-mx-4 mt-10 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 lg:grid lg:grid-cols-8 lg:gap-6 lg:overflow-visible">
        {categoryTree.map((c) => (
          <li key={c.slug} className="w-24 shrink-0 snap-start sm:w-28 lg:w-auto">
            <Link href={`/category/${c.slug}`} className="group flex flex-col items-center gap-3 text-center">
              <span className="relative aspect-square w-full overflow-hidden rounded-full bg-secondary ring-1 ring-border transition group-hover:ring-2 group-hover:ring-brand/60">
                <Image
                  src={departmentImages[c.slug]}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 12vw, 112px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </span>
              <span className="text-sm leading-tight font-medium transition-colors group-hover:text-brand">
                {c.navLabel}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
