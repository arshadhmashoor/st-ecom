import Image from "next/image"
import Link from "next/link"

import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"

/**
 * Brand lockup from the logo: the crown + CR monogram beside "CEYLON ROYAL" in Roman capitals
 * over a ruled "MOBILE", in metallic gold. Made for the royal-black surfaces
 * (header, footer, mobile menu). The monogram is cut from public/brand/logo.png and is hidden
 * below 400px wide, where only the name fits between the header icons.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} home`}
      className={cn("inline-flex items-center gap-2 sm:gap-2.5", className)}
    >
      <Image
        src="/brand/monogram.png"
        alt=""
        width={177}
        height={192}
        unoptimized
        loading="eager"
        className="hidden h-9 w-auto min-[400px]:block sm:h-11"
      />
      <span className="flex flex-col items-center font-display leading-none">
        <span className="text-gold text-[0.95rem] font-semibold tracking-[0.08em] whitespace-nowrap uppercase sm:text-[1.3rem]">
          Ceylon Royal
        </span>
        <span className="mt-1.5 flex w-full items-center gap-1.5">
          <span aria-hidden className="h-px flex-1 bg-linear-to-r from-transparent to-brand" />
          <span className="text-gold pl-[0.42em] text-[0.56rem] font-semibold tracking-[0.42em] uppercase sm:text-[0.66rem]">
            Mobile
          </span>
          <span aria-hidden className="h-px flex-1 bg-linear-to-l from-transparent to-brand" />
        </span>
      </span>
    </Link>
  )
}
