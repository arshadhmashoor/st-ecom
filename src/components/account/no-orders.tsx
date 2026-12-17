import { PackageIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"

/** Empty state for an account's order history. */
export function NoOrders() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-secondary">
        <PackageIcon className="size-6 text-brand" strokeWidth={1.5} />
      </span>
      <h3 className="text-2xl">No orders yet</h3>
      <p className="max-w-sm text-sm text-muted-foreground">
        When you check out while signed in, your orders and their tracking show up here.
      </p>
      <Button asChild>
        <Link href="/shop">Start shopping</Link>
      </Button>
    </div>
  )
}
