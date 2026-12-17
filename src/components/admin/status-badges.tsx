import { AlertTriangleIcon, CircleCheckIcon, CircleDashedIcon, ArchiveIcon, CircleXIcon } from "lucide-react"

import { LOW_STOCK_THRESHOLD } from "@/lib/product"
import type { ProductStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

const productTone: Record<ProductStatus, { label: string; className: string; icon: typeof CircleCheckIcon }> = {
  active: { label: "Active", className: "bg-emerald-50 text-emerald-800 ring-emerald-600/20", icon: CircleCheckIcon },
  draft: { label: "Draft", className: "bg-muted text-muted-foreground ring-border", icon: CircleDashedIcon },
  archived: { label: "Archived", className: "bg-stone-100 text-stone-600 ring-stone-400/30", icon: ArchiveIcon },
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const t = productTone[status]
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", t.className)}>
      <t.icon className="size-3" aria-hidden />
      {t.label}
    </span>
  )
}

/** Stock count with a status cue: icon + word, never colour alone. */
export function StockLevel({ stock, className }: { stock: number; className?: string }) {
  if (stock === 0) {
    return (
      <span className={cn("inline-flex items-center gap-1 text-sm font-medium text-destructive", className)}>
        <CircleXIcon className="size-3.5" aria-hidden />
        Sold out
      </span>
    )
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return (
      <span className={cn("inline-flex items-center gap-1 text-sm font-medium text-amber-800", className)}>
        <AlertTriangleIcon className="size-3.5" aria-hidden />
        {stock} low
      </span>
    )
  }
  return <span className={cn("text-sm tabular-nums", className)}>{stock}</span>
}
