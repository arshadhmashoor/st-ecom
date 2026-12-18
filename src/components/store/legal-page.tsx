import type { ReactNode } from "react"

import { Breadcrumbs } from "@/components/store/page-header"
import { isPlaceholder, legalConfig } from "@/config/legal"

export function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string
  updated: string
  intro?: ReactNode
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
          {intro && <div className="mt-8 space-y-3 leading-relaxed text-muted-foreground">{intro}</div>}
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

/** A bulleted list in a legal section. */
export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5 marker:text-brand/70">{children}</ul>
}

/** A short label at the start of a paragraph or list item. */
export function Term({ children }: { children: ReactNode }) {
  return <strong className="font-medium text-foreground">{children}</strong>
}

/** A link to another site, opened in a new tab. */
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4 hover:text-brand">
      {children}
    </a>
  )
}

/** A business detail from legalConfig, highlighted while it's still a [placeholder]. */
export function Fill({ value }: { value: string | number }) {
  const text = String(value)
  if (!isPlaceholder(text)) return <>{text}</>
  return <mark className="rounded bg-amber-100 px-1 text-amber-950">{text}</mark>
}

/** The store's contact address: a mailto link once it's set, a highlighted placeholder until then. */
export function ContactEmail() {
  const email = legalConfig.contactEmail
  if (isPlaceholder(email)) return <Fill value={email} />
  return (
    <a href={`mailto:${email}`} className="text-foreground underline underline-offset-4 hover:text-brand">
      {email}
    </a>
  )
}
