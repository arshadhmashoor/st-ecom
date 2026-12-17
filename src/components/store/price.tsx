import { formatPrice } from "@/lib/money"
import { cn } from "@/lib/utils"

export function Price({
  cents,
  compareAtCents,
  from,
  className,
}: {
  cents: number
  compareAtCents?: number
  /** Prefix "From" when variants have different prices. */
  from?: boolean
  className?: string
}) {
  const onSale = compareAtCents != null && compareAtCents > cents
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      {from && <span className="text-xs font-normal text-muted-foreground">From</span>}
      <span className="font-semibold">{formatPrice(cents)}</span>
      {onSale && (
        <span className="text-[0.85em] font-normal text-muted-foreground line-through">
          <span className="sr-only">Was </span>
          {formatPrice(compareAtCents)}
        </span>
      )}
    </p>
  )
}
