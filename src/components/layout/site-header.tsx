import { HeartIcon, SearchIcon, ShoppingBagIcon, UserIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { Logo } from "@/components/layout/logo"
import { MobileNav } from "@/components/layout/mobile-nav"
import { Button } from "@/components/ui/button"
import { siteConfig } from "@/config/site"

type SiteHeaderProps = {
  /** Slot for the session-aware cart button (streams in behind Suspense). */
  cartSlot?: ReactNode
  /** Slot for the session-aware account button. */
  accountSlot?: ReactNode
  /** Slot for the search trigger (command palette). */
  searchSlot?: ReactNode
}

const iconButton = "hover:text-brand"

// `dark` applies the royal-black + gold brand tokens from globals.css; page content stays light.
export function SiteHeader({ cartSlot, accountSlot, searchSlot }: SiteHeaderProps) {
  return (
    <header className="dark sticky top-0 z-40 border-b border-brand/25 bg-background text-foreground">
      <div className="container-page grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 lg:h-[4.5rem]">
        <div className="flex items-center gap-1">
          <MobileNav />
          {searchSlot ?? (
            <Button variant="ghost" size="icon" className={iconButton} asChild>
              <Link href="/search" aria-label="Search">
                <SearchIcon className="size-4.5" />
              </Link>
            </Button>
          )}
        </div>

        <Logo />

        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" className={`hidden sm:inline-flex ${iconButton}`} asChild>
            <Link href="/account/wishlist" aria-label="Wishlist">
              <HeartIcon className="size-4.5" />
            </Link>
          </Button>
          {accountSlot ?? (
            <Button variant="ghost" size="icon" className={iconButton} asChild>
              <Link href="/account" aria-label="Account">
                <UserIcon className="size-4.5" />
              </Link>
            </Button>
          )}
          {cartSlot ?? (
            <Button variant="ghost" size="icon" className={iconButton} asChild>
              <Link href="/cart" aria-label="Cart">
                <ShoppingBagIcon className="size-4.5" />
              </Link>
            </Button>
          )}
        </div>
      </div>

      <nav aria-label="Main" className="hidden border-t border-border lg:block">
        <ul className="container-page flex h-11 items-center justify-center gap-7">
          {siteConfig.nav.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="text-sm text-muted-foreground transition-colors hover:text-brand"
              >
                {item.shortTitle}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
