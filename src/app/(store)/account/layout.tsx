import { Suspense } from "react"

import { AccountNav, AccountNavFallback } from "@/components/account/account-nav"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { initials } from "@/lib/format"
import { getCurrentUser } from "@/server/queries/orders"

export default async function AccountLayout({ children }: LayoutProps<"/account">) {
  const user = await getCurrentUser()
  const isAdmin = user.role === "admin"

  return (
    <div className="container-page pt-8 pb-24 sm:pt-10">
      <div className="grid gap-8 lg:grid-cols-[15rem_1fr] lg:gap-12">
        <aside className="space-y-6 lg:sticky lg:top-36 lg:h-fit">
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
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  )
}
