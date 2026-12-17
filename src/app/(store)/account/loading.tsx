import { Skeleton } from "@/components/ui/skeleton"

/** Shown while an account page checks the session and loads, on first visit and on navigation. */
export default function AccountLoading() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-11 w-64" />
      </div>
      <Skeleton className="h-64 w-full rounded-3xl" />
    </div>
  )
}
