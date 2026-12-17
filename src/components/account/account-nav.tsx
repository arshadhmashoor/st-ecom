"use client"

import { HeartIcon, LayoutDashboardIcon, LogOutIcon, PackageIcon, SettingsIcon, UserIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { toast } from "sonner"

import { cn } from "@/lib/utils"

const items = [
  { href: "/account", label: "Overview", icon: UserIcon },
  { href: "/account/orders", label: "Orders", icon: PackageIcon },
  { href: "/account/wishlist", label: "Wishlist", icon: HeartIcon },
  { href: "/account/settings", label: "Settings", icon: SettingsIcon },
]

const linkClass =
  "flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors hover:bg-secondary hover:text-foreground"

function NavLinks({ active, isAdmin }: { active?: string; isAdmin: boolean }) {
  const router = useRouter()
  return (
    <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0">
      {items.map(({ href, label, icon: Icon }) => {
        const current = active === href || (href !== "/account" && active?.startsWith(href))
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(linkClass, current ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" : "text-muted-foreground")}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          </li>
        )
      })}
      {isAdmin && (
        <li className="lg:mt-3 lg:border-t lg:border-border lg:pt-3">
          <Link href="/admin" className={cn(linkClass, "text-muted-foreground")}>
            <LayoutDashboardIcon className="size-4" />
            Admin dashboard
          </Link>
        </li>
      )}
      <li>
        <button
          type="button"
          className={cn(linkClass, "w-full text-muted-foreground")}
          onClick={() => {
            toast("Signed out", { description: "Demo only: sign-in arrives with Neon Auth." })
            router.push("/sign-in")
          }}
        >
          <LogOutIcon className="size-4" />
          Sign out
        </button>
      </li>
    </ul>
  )
}

/** Reads the pathname for the active state; render inside <Suspense> with <AccountNavFallback>. */
export function AccountNav({ isAdmin }: { isAdmin: boolean }) {
  return <NavLinks active={usePathname()} isAdmin={isAdmin} />
}

export function AccountNavFallback({ isAdmin }: { isAdmin: boolean }) {
  return <NavLinks isAdmin={isAdmin} />
}
