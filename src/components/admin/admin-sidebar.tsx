"use client"

import {
  BoxesIcon,
  FolderTreeIcon,
  LayoutDashboardIcon,
  MailIcon,
  PackageIcon,
  ReceiptIcon,
  SettingsIcon,
  StarIcon,
  StoreIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense } from "react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number }

function groups(counts: { pendingOrders: number; hiddenReviews: number }): { label: string; items: NavItem[] }[] {
  return [
    { label: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboardIcon }] },
    {
      label: "Catalog",
      items: [
        { href: "/admin/products", label: "Products", icon: PackageIcon },
        { href: "/admin/categories", label: "Categories", icon: FolderTreeIcon },
        { href: "/admin/inventory", label: "Inventory", icon: BoxesIcon },
      ],
    },
    {
      label: "Sales",
      items: [
        { href: "/admin/orders", label: "Orders", icon: ReceiptIcon, badge: counts.pendingOrders },
        { href: "/admin/customers", label: "Customers", icon: UsersIcon },
      ],
    },
    {
      label: "Engagement",
      items: [
        { href: "/admin/reviews", label: "Reviews", icon: StarIcon, badge: counts.hiddenReviews },
        { href: "/admin/emails", label: "Email outbox", icon: MailIcon },
      ],
    },
    { label: "Store", items: [{ href: "/admin/settings", label: "Settings", icon: SettingsIcon }] },
  ]
}

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`)
}

function NavGroups({ pathname, counts }: { pathname: string | null; counts: Parameters<typeof groups>[0] }) {
  const { setOpenMobile } = useSidebar()
  return groups(counts).map((group) => (
    <SidebarGroup key={group.label}>
      <SidebarGroupLabel className="text-sidebar-foreground/50">{group.label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {group.items.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={active}
                  tooltip={item.label}
                  className="data-[active=true]:text-sidebar-primary"
                >
                  <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
                {!!item.badge && (
                  <SidebarMenuBadge className="rounded-full bg-sidebar-primary/15 text-sidebar-primary">
                    {item.badge}
                  </SidebarMenuBadge>
                )}
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  ))
}

function ActiveNavGroups(props: { counts: Parameters<typeof groups>[0] }) {
  return <NavGroups pathname={usePathname()} {...props} />
}

export function AdminSidebar({ counts }: { counts: { pendingOrders: number; hiddenReviews: number } }) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center border-b border-sidebar-border">
        <Link href="/admin" className="flex items-center gap-2.5 overflow-hidden px-1">
          <Image src="/brand/monogram.png" alt="" width={177} height={192} unoptimized className="h-8 w-auto shrink-0" />
          <span className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="text-gold font-display text-sm font-semibold tracking-[0.08em] whitespace-nowrap uppercase">
              Ceylon Royal
            </span>
            <span className="text-[0.7rem] tracking-[0.2em] text-sidebar-foreground/60 uppercase">Admin</span>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {/* The active item comes from the URL, so it streams in; the fallback is the same menu, unhighlighted. */}
        <Suspense fallback={<NavGroups pathname={null} counts={counts} />}>
          <ActiveNavGroups counts={counts} />
        </Suspense>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Back to store">
              <Link href="/">
                <StoreIcon />
                <span>Back to store</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
