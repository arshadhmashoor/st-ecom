import Link from "next/link"

import { CartButton } from "@/components/cart/cart-button"
import { AccountMenu } from "@/components/layout/account-menu"
import { Logo } from "@/components/layout/logo"
import { MobileNav } from "@/components/layout/mobile-nav"
import { WishlistLink } from "@/components/layout/wishlist-link"
import { SearchCommand } from "@/components/search/search-command"
import { siteConfig } from "@/config/site"
import { getSearchIndex } from "@/server/queries/catalog"
import { getCurrentUser } from "@/server/queries/orders"

// `dark` applies the royal-black + gold brand tokens from globals.css; page content stays light.
export async function SiteHeader() {
  const [index, user] = await Promise.all([getSearchIndex(), getCurrentUser()])

  return (
    <header className="dark sticky top-0 z-40 border-b border-brand/25 bg-background text-foreground">
      <div className="container-page grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 lg:h-18">
        <div className="flex items-center gap-1">
          <MobileNav />
          <SearchCommand index={index} />
        </div>

        <Logo />

        <div className="flex items-center justify-end gap-1">
          <WishlistLink />
          <AccountMenu user={{ name: user.name, email: user.email, role: user.role }} />
          <CartButton />
        </div>
      </div>

      <nav aria-label="Main" className="hidden border-t border-border lg:block">
        <ul className="container-page flex h-11 items-center justify-center gap-7">
          {siteConfig.nav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="text-sm text-muted-foreground transition-colors hover:text-brand">
                {item.shortTitle}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
