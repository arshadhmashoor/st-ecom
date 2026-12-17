"use client"

import { BadgeCheckIcon, EyeIcon, EyeOffIcon, SearchIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { Rating } from "@/components/store/rating"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { setReviewStatus } from "@/server/actions/admin-reviews"
import type { AdminReviewRow } from "@/server/queries/admin"

type Status = AdminReviewRow["status"]
const PAGE = 10

export function ReviewsModeration({ reviews }: { reviews: AdminReviewRow[] }) {
  const [status, setStatus] = useState<Record<string, Status>>(() => Object.fromEntries(reviews.map((r) => [r.id, r.status])))
  const [tab, setTab] = useState<"all" | Status>("all")
  const [rating, setRating] = useState("all")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(0)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reviews
      .filter((r) => (tab === "all" || status[r.id] === tab) && (rating === "all" || r.rating === Number(rating)))
      .filter((r) => !q || `${r.productName} ${r.author} ${r.title} ${r.body}`.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [reviews, status, tab, rating, query])

  const counts = {
    all: reviews.length,
    published: Object.values(status).filter((s) => s === "published").length,
    hidden: Object.values(status).filter((s) => s === "hidden").length,
  }
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE))
  const current = Math.min(page, pageCount - 1)

  /** Optimistic: the row moves right away and moves back if the server refuses. */
  async function apply(r: AdminReviewRow, next: Status) {
    const previous = status[r.id]
    setStatus((s) => ({ ...s, [r.id]: next }))
    const result = await setReviewStatus({ reviewId: r.id, status: next }).catch(() => null)
    if (!result?.ok) {
      setStatus((s) => ({ ...s, [r.id]: previous }))
      toast.error("Couldn't update the review", { description: result?.error ?? "Check your connection and try again." })
      return false
    }
    return true
  }

  async function toggle(r: AdminReviewRow) {
    const previous = status[r.id]
    const next: Status = previous === "published" ? "hidden" : "published"
    if (!(await apply(r, next))) return
    toast(next === "hidden" ? `Hid ${r.author}'s review` : `Published ${r.author}'s review`, {
      description: `${r.productName}'s rating was updated.`,
      action: { label: "Undo", onClick: () => void apply(r, previous) },
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={tab} onValueChange={(v) => (setTab(v as "all" | Status), setPage(0))}>
          <TabsList>
            {(["all", "published", "hidden"] as const).map((t) => (
              <TabsTrigger key={t} value={t} className="capitalize">
                {t} <span className="text-muted-foreground tabular-nums">{counts[t]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex gap-2">
          <InputGroup className="h-10 lg:w-72">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(e) => (setQuery(e.target.value), setPage(0))}
              placeholder="Product, author or text"
              aria-label="Search reviews"
            />
          </InputGroup>
          <Select value={rating} onValueChange={(v) => (setRating(v), setPage(0))}>
            <SelectTrigger className="h-10 w-36" aria-label="Filter by rating">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any rating</SelectItem>
              {[5, 4, 3, 2, 1].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n} {n === 1 ? "star" : "stars"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {visible.length ? (
        <ul className="space-y-3">
          {visible.slice(current * PAGE, (current + 1) * PAGE).map((r) => {
            const hidden = status[r.id] === "hidden"
            return (
              <li
                key={r.id}
                className={cn(
                  "grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[12rem_1fr_auto]",
                  hidden && "bg-muted/50"
                )}
              >
                <Link href={`/products/${r.productSlug}`} target="_blank" className="flex items-center gap-3 self-start">
                  <Image src={r.image} alt="" width={44} height={44} className="size-11 shrink-0 rounded-lg bg-muted object-cover" />
                  <span className="line-clamp-2 text-sm font-medium hover:underline">{r.productName}</span>
                </Link>
                <div className={cn("min-w-0 space-y-1.5", hidden && "opacity-60")}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Rating value={r.rating} className="[&>span:last-child]:hidden" />
                    <p className="text-sm font-semibold">{r.title}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">{r.body}</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{r.author}</span>
                    {r.verified && (
                      <span className="inline-flex items-center gap-1 text-success">
                        <BadgeCheckIcon className="size-3.5" aria-hidden />
                        Verified purchase
                      </span>
                    )}
                    <span>· {formatDate(r.createdAt)}</span>
                  </p>
                </div>
                <div className="flex items-start gap-2 sm:flex-col sm:items-end">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                      hidden ? "bg-stone-200 text-stone-700" : "bg-emerald-50 text-emerald-800"
                    )}
                  >
                    {hidden ? <EyeOffIcon className="size-3" aria-hidden /> : <EyeIcon className="size-3" aria-hidden />}
                    {hidden ? "Hidden" : "Published"}
                  </span>
                  <Button variant="outline" size="sm" onClick={() => toggle(r)}>
                    {hidden ? "Publish" : "Hide"}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <Empty className="rounded-2xl border border-border bg-card py-14">
          <EmptyHeader>
            <EmptyTitle>No reviews match</EmptyTitle>
            <EmptyDescription>Try another tab, rating or search.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>
          {visible.length} {visible.length === 1 ? "review" : "reviews"}
          {pageCount > 1 && ` · page ${current + 1} of ${pageCount}`}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={current >= pageCount - 1} onClick={() => setPage(current + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
