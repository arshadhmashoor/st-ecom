"use client"

/**
 * next/image loader. Photos uploaded through the admin live on ImageKit, which resizes and
 * compresses them on its CDN (`tr=w-…,q-…`), so Vercel's image optimizer and its small free quota
 * are never used. The bundled sample photos are already sized WebP files and are served as-is; the
 * width only goes in the query so each srcset entry has its own URL.
 */

const endpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.replace(/\/+$/, "")

export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (endpoint && src.startsWith(`${endpoint}/`)) {
    const url = new URL(src)
    url.searchParams.set("tr", `w-${width},q-${quality ?? 80}`)
    return url.toString()
  }
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`
}
