import { ArrowRightIcon, HeadsetIcon, ShieldCheckIcon, TruckIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { storyImage } from "@/lib/mock/catalog"
import { freeShippingFrom } from "@/lib/shipping-copy"

const promises = [
  {
    icon: ShieldCheckIcon,
    title: "Quality checked",
    body: "Every charger, cable and power bank is safety-tested before it ships.",
  },
  {
    icon: TruckIcon,
    title: "Fast, tracked delivery",
    body: `Dispatched within a day, and free anywhere in Sri Lanka from ${freeShippingFrom}.`,
  },
  {
    icon: HeadsetIcon,
    title: "Real people, real help",
    body: "Not sure what fits your phone? Our team will find the right match.",
  },
]

export function Story() {
  return (
    <section className="bg-secondary/50">
      <div className="container-page grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl ring-1 ring-border/60">
          <Image
            src={storyImage}
            alt="A woman smiling while using a tablet at a wooden table"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="space-y-6">
          <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">Why Ceylon Royal</p>
          <h2 className="text-3xl text-balance sm:text-4xl">Technology that feels at home</h2>
          <p className="max-w-lg text-muted-foreground">
            We choose accessories the way you choose furniture: for how they work, how long they
            last and how they look in your space.
          </p>
          <ul className="space-y-5">
            {promises.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-card ring-1 ring-border">
                  <Icon className="size-[1.1rem] text-brand" strokeWidth={1.6} />
                </span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ul>
          <Button size="lg" className="h-12 px-7" asChild>
            <Link href="/shop">
              Shop all accessories <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
