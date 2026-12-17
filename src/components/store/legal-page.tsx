import { InfoIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Breadcrumbs } from "@/components/store/page-header"

export function LegalPage({
  title,
  updated,
  sections,
}: {
  title: string
  updated: string
  sections: { id: string; title: string; body: ReactNode }[]
}) {
  return (
    <div className="container-page pt-8 pb-24 sm:pt-10">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: title }]} />
      <div className="mt-8 grid gap-12 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <div className="sticky top-36 space-y-3">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase">On this page</p>
            <ul className="space-y-2 text-sm">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-muted-foreground hover:text-brand">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
        <article className="max-w-2xl">
          <h1 className="text-4xl sm:text-5xl">{title}</h1>
          <p className="mt-3 text-sm text-muted-foreground">Last updated {updated}</p>
          <p className="mt-8 flex gap-3 rounded-2xl bg-secondary/70 p-4 text-sm">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-brand" />
            Ceylon Royal Mobile is a portfolio demo. No real orders are taken, payments run in Stripe test mode, and
            no card is ever charged.
          </p>
          <div className="mt-10 space-y-10">
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-32 space-y-3 leading-relaxed text-muted-foreground">
                <h2 className="text-2xl text-foreground">{s.title}</h2>
                {s.body}
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  )
}
