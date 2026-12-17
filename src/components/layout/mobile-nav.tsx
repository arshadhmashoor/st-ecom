"use client"

import { ChevronRightIcon, MenuIcon } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Logo } from "@/components/layout/logo"
import { departmentIcons } from "@/components/store/category-icons"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { categoryTree } from "@/config/categories"

export function MobileNav() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="hover:text-brand lg:hidden" aria-label="Open menu">
          <MenuIcon className="size-5" />
        </Button>
      </SheetTrigger>
      {/* `dark`: the menu uses the same royal-black + gold tokens as the header. */}
      <SheetContent side="left" className="dark w-80 border-brand/25">
        <SheetHeader className="border-b border-border pb-5">
          <SheetTitle asChild>
            <Logo className="self-start" />
          </SheetTitle>
        </SheetHeader>
        <nav aria-label="Departments" className="flex flex-col gap-0.5 overflow-y-auto px-3 pb-6">
          <Link
            href="/shop"
            onClick={close}
            className="flex items-center justify-between rounded-md px-3 py-3 font-heading text-lg text-brand hover:bg-muted"
          >
            Shop all <ChevronRightIcon className="size-4" />
          </Link>
          {categoryTree.map((c) => {
            const Icon = departmentIcons[c.slug]
            return (
              <Link
                key={c.slug}
                href={`/category/${c.slug}`}
                onClick={close}
                className="flex items-center gap-3 rounded-md px-3 py-3 text-[0.95rem] hover:bg-muted hover:text-brand"
              >
                <Icon className="size-4.5 text-brand" strokeWidth={1.5} />
                {c.name}
              </Link>
            )
          })}
        </nav>
      </SheetContent>
    </Sheet>
  )
}
