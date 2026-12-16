import { HeartIcon, SearchIcon, ShoppingBagIcon, UserIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { Logo } from "@/components/layout/logo"
import { MobileNav } from "@/components/layout/mobile-nav"
import { ThemeToggle } from "@/components/layout/theme-toggle"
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

export function SiteHeader({ cartSlot, accountSlot, searchSlot }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="container-page flex h-16 items-center gap-4">
        <MobileNav />
        <Logo className="shrink-0" />
        <nav aria-label="Main" className="ml-8 hidden items-center gap-6 lg:flex">
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.title}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {searchSlot ?? (
            <Button variant="ghost" size="icon" asChild>
              <Link href="/search" aria-label="Search">
                <SearchIcon className="size-[18px]" />
              </Link>
            </Button>
          )}
          <ThemeToggle />
          <Button variant="ghost" size="icon" className="hidden sm:inline-flex" asChild>
            <Link href="/account/wishlist" aria-label="Wishlist">
              <HeartIcon className="size-[18px]" />
            </Link>
          </Button>
          {accountSlot ?? (
            <Button variant="ghost" size="icon" asChild>
              <Link href="/account" aria-label="Account">
                <UserIcon className="size-[18px]" />
              </Link>
            </Button>
          )}
          {cartSlot ?? (
            <Button variant="ghost" size="icon" asChild>
              <Link href="/cart" aria-label="Cart">
                <ShoppingBagIcon className="size-[18px]" />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
