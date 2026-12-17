"use client"

import { HeartIcon, LayoutDashboardIcon, LogOutIcon, PackageIcon, SettingsIcon, UserIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { authClient, runAuth } from "@/lib/auth/client"
import { initials } from "@/lib/format"

/** Signs out, then reloads server-rendered parts (header, account pages) without the session. */
export function useSignOut() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  async function signOut() {
    setPending(true)
    const { error } = await runAuth(() => authClient.signOut())
    setPending(false)
    if (error) {
      toast.error("Couldn't sign you out", { description: "Check your connection and try again." })
      return
    }
    toast("Signed out", { description: "See you soon." })
    router.push("/")
    router.refresh()
  }
  return { signOut, pending }
}

/** Shown to signed-out visitors (and while the session streams in). */
export function SignInLink() {
  return (
    <Button variant="ghost" size="icon" className="hover:text-brand" asChild>
      <Link href="/sign-in" aria-label="Sign in">
        <UserIcon className="size-4.5" />
      </Link>
    </Button>
  )
}

/** Header menu for a signed-in shopper; the admin link shows for admins only. */
export function AccountMenu({ user }: { user: { name: string; email: string; role: "customer" | "admin" } }) {
  const { signOut, pending } = useSignOut()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="hover:text-brand" aria-label="Account menu">
          <UserIcon className="size-4.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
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
          <DropdownMenuItem asChild>
            <Link href="/account"><UserIcon />My account</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/account/orders"><PackageIcon />Orders</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/account/wishlist"><HeartIcon />Wishlist</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/account/settings"><SettingsIcon />Settings</Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {user.role === "admin" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/admin"><LayoutDashboardIcon />Admin dashboard</Link>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={pending} onSelect={signOut}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
