"use client"

import { TruckIcon } from "lucide-react"

import { Progress } from "@/components/ui/progress"
import { siteConfig } from "@/config/site"
import { formatPrice } from "@/lib/money"

export function FreeShippingMeter({ subtotalCents }: { subtotalCents: number }) {
  const threshold = siteConfig.shipping.freeThresholdCents
  const remaining = Math.max(0, threshold - subtotalCents)
  return (
    <div className="space-y-2 rounded-xl bg-secondary/70 p-3.5">
      <p className="flex items-center gap-2 text-sm">
        <TruckIcon className="size-4 text-brand" />
        {remaining > 0 ? (
          <span>
            You&apos;re <strong className="font-semibold">{formatPrice(remaining)}</strong> away from free shipping
          </span>
        ) : (
          <span>Your order ships free with standard delivery</span>
        )}
      </p>
      <Progress value={Math.min(100, (subtotalCents / threshold) * 100)} className="h-1.5" aria-label="Progress to free shipping" />
    </div>
  )
}
