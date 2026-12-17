"use client"

import { Trash2Icon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { QuantityStepper } from "@/components/cart/quantity-stepper"
import { Button } from "@/components/ui/button"
import { MAX_PER_LINE, removeLine, setLineQuantity, type CartLine } from "@/lib/client/cart"
import { formatPrice } from "@/lib/money"
import { cn } from "@/lib/utils"

export function CartLineItem({
  line,
  compact,
  onNavigate,
}: {
  line: CartLine
  compact?: boolean
  onNavigate?: () => void
}) {
  const href = `/products/${line.slug}`
  return (
    <li className={cn("flex gap-4", compact ? "py-4" : "py-6")}>
      <Link
        href={href}
        onClick={onNavigate}
        className={cn("relative shrink-0 overflow-hidden rounded-xl bg-secondary", compact ? "size-20" : "size-24 sm:size-28")}
      >
        <Image src={line.image} alt="" fill sizes="112px" className="object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={href} onClick={onNavigate} className="line-clamp-2 text-sm font-medium hover:text-brand">
              {line.name}
            </Link>
            <p className="mt-0.5 text-xs text-muted-foreground">{line.variantName}</p>
            {!compact && <p className="mt-0.5 text-xs text-muted-foreground">SKU {line.sku}</p>}
          </div>
          <p className="text-sm font-semibold whitespace-nowrap">{formatPrice(line.unitPriceCents * line.quantity)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <QuantityStepper
            size="sm"
            label={line.name}
            value={line.quantity}
            max={Math.min(line.maxQuantity, MAX_PER_LINE)}
            onChange={(q) => setLineQuantity(line.variantId, q)}
          />
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => removeLine(line.variantId)}
          >
            <Trash2Icon data-icon="inline-start" />
            Remove
          </Button>
        </div>
        {line.quantity >= line.maxQuantity && (
          <p className="mt-2 text-xs text-brand">Only {line.maxQuantity} in stock</p>
        )}
      </div>
    </li>
  )
}
