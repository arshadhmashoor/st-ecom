import Image from "next/image"

import { SectionHeading } from "@/components/store/section-heading"
import { gallery } from "@/lib/mock/catalog"

export function Gallery() {
  return (
    <section className="container-page py-16 sm:py-20">
      <SectionHeading eyebrow="#CeylonRoyalMobile" title="Styled by our community" />
      <ul className="mt-10 grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
        {gallery.map((g) => (
          <li key={g.image} className="group relative aspect-square overflow-hidden rounded-xl">
            <Image
              src={g.image}
              alt={g.alt}
              fill
              sizes="(min-width: 1024px) 16vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
