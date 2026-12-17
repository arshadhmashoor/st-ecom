import { ExternalLinkIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAdmin } from "@/lib/auth/session"
import { initials } from "@/lib/format"
import { getAdminReviews } from "@/server/queries/admin"
import { listOrders } from "@/server/queries/orders"

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · Ceylon Royal Mobile" },
  robots: { index: false, follow: false },
}

/**
 * The admin shell renders only for admins (ADMIN_EMAILS); everyone else gets a 404. The proxy has
 * already sent signed-out visitors to sign-in, and every admin data function checks the role again.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AdminShellFallback />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  )
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin()
  const [orders, reviews] = await Promise.all([listOrders({ status: "paid", page: 1 }), getAdminReviews()])
  const counts = { pendingOrders: orders.total, hiddenReviews: reviews.filter((r) => r.status === "hidden").length }

  return (
    <SidebarProvider>
      <AdminSidebar counts={counts} />
      <SidebarInset className="min-w-0 bg-background">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur md:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-5" />
          <Badge variant="outline" className="hidden font-normal text-muted-foreground sm:inline-flex">
            Sample data · changes aren&apos;t saved
          </Badge>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/" target="_blank">
                View store
                <ExternalLinkIcon data-icon="inline-end" />
              </Link>
            </Button>
            <div className="flex items-center gap-2.5 pl-1">
              <Avatar className="size-8">
                <AvatarFallback className="bg-primary text-xs text-primary-foreground">{initials(user.name)}</AvatarFallback>
              </Avatar>
              <div className="hidden text-sm leading-tight md:block">
                <p className="font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">Store admin</p>
              </div>
            </div>
          </div>
        </header>
        <div className="mx-auto w-full max-w-7xl flex-1 p-4 pb-16 md:p-8">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

/** Shown while the session is checked: no navigation, so nothing about the admin leaks. */
function AdminShellFallback() {
  return (
    <div className="flex min-h-svh">
      <div className="hidden w-64 shrink-0 bg-sidebar md:block" />
      <div className="flex-1">
        <div className="h-16 border-b border-border" />
        <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-[32rem] w-full rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
