"use client"

import { RotateCcwIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

export function ReturnButton({ orderNumber }: { orderNumber: string }) {
  return (
    <Button
      variant="outline"
      onClick={() =>
        toast("Return requested", {
          description: `We've emailed a prepaid return label for ${orderNumber}. (Demo: self-service returns are planned after v1.)`,
        })
      }
    >
      <RotateCcwIcon data-icon="inline-start" /> Start a return
    </Button>
  )
}
