import Image from "next/image"

import { NewsletterForm } from "@/components/home/newsletter-form"
import { newsletterImage } from "@/lib/mock/catalog"

export function Newsletter() {
  return (
    <section className="bg-secondary">
      <div className="container-page grid items-center gap-10 py-14 lg:grid-cols-[1fr_22rem] lg:py-16">
        <div className="space-y-5">
          <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">The Royal Circle</p>
          <h2 className="text-3xl text-balance sm:text-4xl">New arrivals, first.</h2>
          <p className="max-w-md text-muted-foreground">
            Setup ideas and early access to new accessories, once a month. No spam, unsubscribe
            any time.
          </p>
          <NewsletterForm />
        </div>
        <div className="relative hidden aspect-square overflow-hidden rounded-2xl lg:block">
          <Image src={newsletterImage} alt="" fill sizes="22rem" className="object-cover" />
        </div>
      </div>
    </section>
  )
}
