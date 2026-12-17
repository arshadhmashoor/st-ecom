import { StarIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export function Rating({
  value,
  count,
  className,
}: {
  value: number
  count?: number
  className?: string
}) {
  const filled = Math.round(value)
  return (
    <div className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", className)}>
      <span className="flex gap-0.5" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <StarIcon
            key={i}
            className={cn(
              "size-3.5",
              i < filled ? "fill-brand text-brand" : "fill-transparent text-border"
            )}
          />
        ))}
      </span>
      <span className="sr-only">
        Rated {value.toFixed(1)} out of 5{count != null ? `, ${count} reviews` : ""}
      </span>
      <span aria-hidden>
        {value.toFixed(1)}
        {count != null && ` (${count})`}
      </span>
    </div>
  )
}
