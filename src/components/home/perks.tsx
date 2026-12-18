import { BadgeCheckIcon, LockIcon, RotateCcwIcon, TruckIcon } from "lucide-react"

import { freeShippingFrom } from "@/lib/shipping-copy"

const perks = [
  { icon: TruckIcon, title: "Free delivery", body: `Island-wide from ${freeShippingFrom}` },
  { icon: RotateCcwIcon, title: "30-day returns", body: "Easy, no-fuss returns" },
  { icon: BadgeCheckIcon, title: "Quality checked", body: "Every charger safety-tested" },
  { icon: LockIcon, title: "Secure checkout", body: "Payments handled by Stripe" },
]

export function Perks() {
  return (
    <section aria-label="Why shop with us" className="border-y border-border/70 bg-secondary/60">
      <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-6 py-7 lg:grid-cols-4">
        {perks.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex items-center gap-2.5 sm:gap-3.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-card ring-1 ring-border sm:size-10">
              <Icon className="size-[1.1rem] text-brand" strokeWidth={1.6} />
            </span>
            <div>
              <p className="text-sm font-medium">{title}</p>
              <p className="hidden text-xs text-muted-foreground sm:block">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
