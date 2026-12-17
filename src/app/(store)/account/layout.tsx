import { Suspense } from "react"

import { AccountNav, AccountNavFallback } from "@/components/account/account-nav"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { getCurrentUser } from "@/lib/auth/session"
import { initials } from "@/lib/format"

// The session is read inside <Suspense>: the sidebar has its own boundary and each page streams in
// behind loading.tsx, which also keeps navigations between account pages instant.
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="container-page pt-8 pb-24 sm:pt-10">
      <div className="grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
        <aside className="space-y-6 lg:sticky lg:top-36 lg:h-fit">
          <Suspense fallback={<SidebarFallback />}>
            <AccountSidebar />
          </Suspense>
        </aside>
        <div className="min-w-0">
          {children}
        </div>
      </div>
    </div>
  )
}

async function AccountSidebar() {
  const user = await getCurrentUser()
  if (!user) return <SidebarFallback />
  const isAdmin = user.role === "admin"
  return (
    <>
      <div className="hidden items-center gap-3 lg:flex">
        <Avatar className="size-11">
          <AvatarFallback className="bg-primary text-sm text-primary-foreground">{initials(user.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <nav aria-label="Account">
        <Suspense fallback={<AccountNavFallback isAdmin={isAdmin} />}>
          <AccountNav isAdmin={isAdmin} />
        </Suspense>
      </nav>
    </>
  )
}

function SidebarFallback() {
  return (
    <>
      <div className="hidden items-center gap-3 lg:flex">
        <Skeleton className="size-11 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-36" />
        </div>
      </div>
      <nav aria-label="Account">
        <AccountNavFallback isAdmin={false} />
      </nav>
    </>
  )
}
