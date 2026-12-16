import Link from "next/link"

import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("font-heading text-2xl font-medium tracking-tight", className)}
      aria-label={`${siteConfig.name} home`}
    >
      ST<span className="text-brand">·</span>ecom
    </Link>
  )
}
