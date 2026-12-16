import Link from "next/link"

import { Logo } from "@/components/layout/logo"
import { siteConfig } from "@/config/site"

const columns = [
  { title: "Shop", links: siteConfig.footer.shop },
  { title: "Help", links: siteConfig.footer.help },
  { title: "Legal", links: siteConfig.footer.legal },
]

// `dark` scopes the espresso tokens from globals.css to the footer only (the site is light-only).
export function SiteFooter() {
  return (
    <footer className="dark mt-24 bg-background text-foreground">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">{siteConfig.tagline}.</p>
          <p className="text-xs text-muted-foreground">
            A portfolio project built with Next.js, Neon, Stripe &amp; ImageKit.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="font-sans text-xs font-semibold tracking-[0.18em] uppercase">
              {col.title}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border/60">
        <p className="container-page py-6 text-xs text-muted-foreground">
          © {siteConfig.name}. Demo store — payments run in Stripe test mode.
        </p>
      </div>
    </footer>
  )
}
