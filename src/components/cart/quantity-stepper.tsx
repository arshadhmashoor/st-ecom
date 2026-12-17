"use client"

import { MinusIcon, PlusIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function QuantityStepper({
  value,
  max,
  onChange,
  label,
  size = "default",
  className,
}: {
  value: number
  max: number
  onChange: (value: number) => void
  /** What is being counted, for screen readers (e.g. the product name). */
  label: string
  size?: "default" | "sm"
  className?: string
}) {
  const sm = size === "sm"
  return (
    <div
      role="group"
      aria-label={`Quantity of ${label}`}
      className={cn("inline-flex items-center rounded-lg border border-input bg-card", className)}
    >
      <Button
        type="button"
        variant="ghost"
        size={sm ? "icon-sm" : "icon-lg"}
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <MinusIcon />
      </Button>
      <output aria-live="polite" className={cn("text-center text-sm tabular-nums", sm ? "w-6" : "w-9")}>
        {value}
      </output>
      <Button
        type="button"
        variant="ghost"
        size={sm ? "icon-sm" : "icon-lg"}
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon />
      </Button>
    </div>
  )
}
