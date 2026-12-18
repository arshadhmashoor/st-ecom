import { ChevronDownIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { DISTRICTS } from "@/lib/validation"

/**
 * Sri Lanka's districts as a native select, styled like the text inputs. Native keeps it a plain
 * form field (read through FormData) with the platform's own picker on phones.
 */
export function DistrictSelect({ className, defaultValue, ...props }: React.ComponentProps<"select">) {
  const known = typeof defaultValue === "string" && (DISTRICTS as readonly string[]).includes(defaultValue)
  return (
    <div className="relative">
      <select
        defaultValue={known ? defaultValue : ""}
        className={cn(
          "h-11 w-full min-w-0 appearance-none rounded-lg border border-input bg-transparent py-1 pr-9 pl-2.5 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&:has(option[value='']:checked)]:text-muted-foreground",
          className
        )}
        {...props}
      >
        <option value="" disabled>
          Choose…
        </option>
        {DISTRICTS.map((d) => (
          <option key={d} value={d} className="text-foreground">
            {d}
          </option>
        ))}
      </select>
      <ChevronDownIcon aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  )
}
