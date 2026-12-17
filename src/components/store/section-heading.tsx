import { ArrowRightIcon } from "lucide-react"
import Link from "next/link"

import { cn } from "@/lib/utils"

export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel = "View all",
  className,
}: {
  eyebrow: string
  title: string
  href?: string
  linkLabel?: string
  className?: string
}) {
  return (
    <div className={cn("flex items-end justify-between gap-4", className)}>
      <div>
        <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">{eyebrow}</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">{title}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className="hidden shrink-0 items-center gap-1.5 text-sm font-medium transition-colors hover:text-brand sm:inline-flex"
        >
          {linkLabel} <ArrowRightIcon className="size-4" />
        </Link>
      )}
    </div>
  )
}
