import Link from "next/link"

import { Logo } from "@/components/layout/logo"
import { categoryTree } from "@/config/categories"
import { siteConfig } from "@/config/site"

const columns = [
  {
    title: "Departments",
    links: categoryTree.map((c) => ({ title: c.name, href: `/category/${c.slug}` })),
  },
  { title: "Shop", links: siteConfig.footer.shop },
  { title: "Help", links: siteConfig.footer.help },
  { title: "Legal", links: siteConfig.footer.legal },
]

// `dark` applies the royal-black + gold brand tokens from globals.css (the site itself is light-only).
export function SiteFooter() {
  return (
    <footer className="dark border-t border-brand/25 bg-background text-foreground">
      <div className="container-page grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-4 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="col-span-2 space-y-4 md:col-span-4 lg:col-span-1">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">{siteConfig.tagline}.</p>
          <p className="text-xs text-muted-foreground">
            A portfolio project built with Next.js, Neon, Stripe &amp; ImageKit.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="font-sans text-xs font-semibold tracking-[0.18em] text-brand uppercase">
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
      <div className="border-t border-border">
        <p className="container-page py-6 text-xs text-muted-foreground">
          © {siteConfig.name}. Demo store — payments run in Stripe test mode.
        </p>
      </div>
    </footer>
  )
}
