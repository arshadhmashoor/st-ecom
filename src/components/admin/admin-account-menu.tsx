"use client"

import {
  ChevronDownIcon,
  ExternalLinkIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  PackageIcon,
  ReceiptIcon,
  SettingsIcon,
  StarIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"
import Link from "next/link"

import { useSignOut } from "@/components/layout/account-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { initials } from "@/lib/format"

const shortcuts = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/admin/orders", label: "Orders", icon: ReceiptIcon, count: "pendingOrders" },
  { href: "/admin/products", label: "Products", icon: PackageIcon },
  { href: "/admin/customers", label: "Customers", icon: UsersIcon },
  { href: "/admin/reviews", label: "Reviews", icon: StarIcon, count: "hiddenReviews" },
  { href: "/admin/settings", label: "Store settings", icon: SettingsIcon },
] as const

/** The admin header's profile menu: who's signed in, shortcuts to admin pages, the store and signing out. */
export function AdminAccountMenu({
  user,
  counts,
}: {
  user: { name: string; email: string }
  counts: { pendingOrders: number; hiddenReviews: number }
}) {
  const { signOut, pending } = useSignOut()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-auto gap-2.5 px-1.5 py-1 md:pr-2" aria-label="Admin account menu">
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary text-xs text-primary-foreground">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <span className="hidden text-left text-sm leading-tight md:block">
            <span className="block font-medium">{user.name}</span>
            <span className="block text-xs font-normal text-muted-foreground">Store admin</span>
          </span>
          <ChevronDownIcon className="hidden size-4 text-muted-foreground md:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 py-2 font-normal">
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary text-xs text-primary-foreground">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-foreground">{user.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {shortcuts.map((s) => {
            const count = "count" in s ? counts[s.count] : 0
            return (
              <DropdownMenuItem key={s.href} asChild>
                <Link href={s.href}>
                  <s.icon />
                  {s.label}
                  {count > 0 && <DropdownMenuShortcut className="tracking-normal">{count}</DropdownMenuShortcut>}
                </Link>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/" target="_blank">
              <ExternalLinkIcon />
              View store
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/account/settings">
              <UserIcon />
              My account
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={pending} onSelect={signOut}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
