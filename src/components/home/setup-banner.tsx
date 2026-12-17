import { ArrowRightIcon, CrownIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { setupBannerImage } from "@/lib/mock/catalog"

// The copy sits in a `dark` scope so the button picks up the royal gold primary from globals.css.
export function SetupBanner() {
  return (
    <section className="container-page">
      <div className="relative isolate flex min-h-[22rem] items-center justify-center overflow-hidden rounded-3xl px-6 py-16 text-center sm:min-h-[26rem]">
        <Image
          src={setupBannerImage}
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-black/55 sm:bg-black/45" />
        <div className="dark max-w-xl space-y-5 text-foreground">
          <CrownIcon className="mx-auto size-6 text-brand" strokeWidth={1.4} />
          <h2 className="text-3xl text-balance sm:text-5xl">Build your royal desk setup</h2>
          <p className="text-foreground/85">
            Stands, docks, keyboards and headphones that work beautifully together.
          </p>
          <Button size="lg" className="h-12 px-7" asChild>
            <Link href="/category/computer-gaming">
              Shop the setup <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
