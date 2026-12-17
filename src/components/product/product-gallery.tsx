"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import Image from "next/image"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import type { ProductMedia } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Main image with hover zoom (desktop), arrows, and a thumbnail strip. */
export function ProductGallery({ media, name }: { media: ProductMedia[]; name: string }) {
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const current = media[index]
  const many = media.length > 1
  const step = (d: number) => setIndex((i) => (i + d + media.length) % media.length)

  return (
    <div className="flex min-w-0 flex-col-reverse gap-3 lg:sticky lg:top-28 lg:flex-row lg:items-start lg:gap-4">
      {many && (
        <ul className="flex gap-2.5 lg:flex-col" aria-label="Product images">
          {media.map((m, i) => (
            <li key={m.url}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1}: ${m.alt}`}
                aria-current={i === index}
                className={cn(
                  "relative block size-16 overflow-hidden rounded-xl bg-secondary ring-offset-2 ring-offset-background transition sm:size-20",
                  i === index ? "ring-2 ring-foreground" : "opacity-70 hover:opacity-100"
                )}
              >
                <Image src={m.url} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        className="group relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-3xl bg-secondary"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <Image
          key={current.url}
          src={current.url}
          alt={current.alt || name}
          fill
          preload
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover transition-transform duration-200 ease-out"
          style={zoom ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />
        {many && (
          <>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Previous image"
              onClick={() => step(-1)}
              className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-card/90 opacity-100 backdrop-blur-sm transition-opacity lg:opacity-0 lg:group-hover:opacity-100"
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Next image"
              onClick={() => step(1)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-card/90 opacity-100 backdrop-blur-sm transition-opacity lg:opacity-0 lg:group-hover:opacity-100"
            >
              <ChevronRightIcon />
            </Button>
            <p className="absolute right-4 bottom-4 rounded-full bg-card/90 px-2.5 py-1 text-xs tabular-nums backdrop-blur-sm">
              {index + 1} / {media.length}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
