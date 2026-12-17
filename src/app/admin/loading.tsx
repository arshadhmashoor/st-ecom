import { Skeleton } from "@/components/ui/skeleton"

/** Shown while an admin page checks the role and loads, on first visit and on navigation. */
export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-[40rem] w-full rounded-2xl" />
    </div>
  )
}
