import Link from "next/link"

import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"

/**
 * Wordmark lockup modelled on the brand logo: "THE ROYAL" in Roman capitals over a ruled
 * "MOBILE", in metallic gold. Made for the royal-black surfaces (header, footer, mobile menu).
 */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} home`}
      className={cn("inline-flex flex-col items-center font-display leading-none", className)}
    >
      <span className="text-gold text-[1.15rem] font-semibold tracking-[0.12em] uppercase sm:text-[1.35rem]">
        The Royal
      </span>
      <span className="mt-1.5 flex w-full items-center gap-1.5">
        <span aria-hidden className="h-px flex-1 bg-linear-to-r from-transparent to-brand" />
        <span className="text-gold pl-[0.42em] text-[0.58rem] font-semibold tracking-[0.42em] uppercase sm:text-[0.66rem]">
          Mobile
        </span>
        <span aria-hidden className="h-px flex-1 bg-linear-to-l from-transparent to-brand" />
      </span>
    </Link>
  )
}
