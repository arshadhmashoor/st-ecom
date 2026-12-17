import Link from "next/link"
import { Suspense } from "react"

import { CartButton } from "@/components/cart/cart-button"
import { AccountMenu, SignInLink } from "@/components/layout/account-menu"
import { Logo } from "@/components/layout/logo"
import { MobileNav } from "@/components/layout/mobile-nav"
import { WishlistLink } from "@/components/layout/wishlist-link"
import { WishlistSync } from "@/components/layout/wishlist-sync"
import { SearchCommand } from "@/components/search/search-command"
import { siteConfig } from "@/config/site"
import { getCurrentUser } from "@/lib/auth/session"
import { isTaxCharged } from "@/lib/pricing"
import { getSearchIndex } from "@/server/queries/catalog"
import { getWishlistIds } from "@/server/queries/customer"
import { getTaxSettings } from "@/server/queries/settings"

// `dark` applies the royal-black + gold brand tokens from globals.css; page content stays light.
export async function SiteHeader() {
  const [index, tax] = await Promise.all([getSearchIndex(), getTaxSettings()])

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
          <Suspense fallback={<SignInLink />}>
            <HeaderAccount />
          </Suspense>
          <CartButton taxEnabled={isTaxCharged(tax)} />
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

/**
 * Streams in after the static header: the account menu when signed in, otherwise a sign-in link.
 * It also hands the account's wishlist to the hearts on the page.
 */
async function HeaderAccount() {
  const user = await getCurrentUser()
  if (!user) {
    return (
      <>
        <WishlistSync ids={[]} signedIn={false} />
        <SignInLink />
      </>
    )
  }
  const wishlist = await getWishlistIds(user.id)
  return (
    <>
      <WishlistSync ids={wishlist} signedIn />
      <AccountMenu user={{ name: user.name, email: user.email, role: user.role }} />
    </>
  )
}
