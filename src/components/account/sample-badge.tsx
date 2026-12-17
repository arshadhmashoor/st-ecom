import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/** Marks the sample order history every account sees until checkout is connected. */
export function SampleBadge() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" tabIndex={0} className="cursor-default font-normal text-muted-foreground">
          Sample orders
        </Badge>
      </TooltipTrigger>
      <TooltipContent className="max-w-60">
        Checkout isn&apos;t connected yet, so every account shows the same example orders.
      </TooltipContent>
    </Tooltip>
  )
}
