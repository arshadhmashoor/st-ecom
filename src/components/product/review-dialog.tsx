"use client"

import { PenLineIcon, StarIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { getReviewEligibility, submitReview, type ReviewEligibility } from "@/server/actions/reviews"

const notices: Record<Exclude<ReviewEligibility, "eligible">, string> = {
  signin: "Reviews are written by customers who bought this product. Sign in to the account you ordered with.",
  "not-buyer": "Reviews are open to customers who bought this product, so every review is a verified purchase.",
  reviewed: "You've already reviewed this product. Thank you!",
}

/** "Write a review": open to signed-in customers with a paid order for this product. */
export function ReviewDialog({ productId, productName }: { productId: string; productName: string }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [eligibility, setEligibility] = useState<ReviewEligibility | "loading" | "error">("loading")
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function check() {
    setEligibility("loading")
    try {
      const res = await getReviewEligibility({ productId })
      setEligibility(res.ok ? res.data : "error")
    } catch {
      setEligibility("error")
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const title = String(data.get("title") ?? "").trim()
    const body = String(data.get("body") ?? "").trim()
    if (!rating) return setError("Choose a star rating.")
    if (title.length < 3) return setError("Give your review a short title.")
    if (body.length < 20) return setError("Tell us a little more (20 characters or more).")
    setError(null)
    setSending(true)
    try {
      const res = await submitReview({ productId, rating, title, body })
      if (!res.ok) return setError(res.error)
      setOpen(false)
      setRating(0)
      toast.success("Thanks for your review", { description: "It's live on this page as a verified purchase." })
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.")
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) {
          setError(null)
          void check()
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="lg" className="h-11">
          <PenLineIcon data-icon="inline-start" />
          Write a review
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-normal">Review {productName}</DialogTitle>
          <DialogDescription>Every review on this store comes from a verified purchase.</DialogDescription>
        </DialogHeader>

        {eligibility === "loading" ? (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground" role="status">
            <Spinner /> Checking your orders…
          </div>
        ) : eligibility === "error" ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">We couldn&apos;t check your orders just now.</p>
            <Button variant="outline" onClick={() => void check()}>
              Try again
            </Button>
          </div>
        ) : eligibility !== "eligible" ? (
          <>
            <p className="py-2 text-sm leading-relaxed text-muted-foreground">{notices[eligibility]}</p>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Close</Button>
              </DialogClose>
              {eligibility === "signin" && (
                <Button asChild>
                  <Link href={`/sign-in?next=${encodeURIComponent(`${pathname}#reviews`)}`}>Sign in</Link>
                </Button>
              )}
            </DialogFooter>
          </>
        ) : (
          <>
            <form id="review-form" className="space-y-5" onSubmit={onSubmit} noValidate>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Your rating</legend>
                <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`${n} star${n > 1 ? "s" : ""}`}
                      aria-pressed={rating === n}
                      onMouseEnter={() => setHover(n)}
                      onClick={() => setRating(n)}
                      className="rounded p-0.5"
                    >
                      <StarIcon
                        className={cn("size-7 text-brand", (hover || rating) >= n ? "fill-brand" : "fill-transparent")}
                        strokeWidth={1.5}
                      />
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-2">
                <Label htmlFor="review-title">Title</Label>
                <Input id="review-title" name="title" placeholder="Sum it up in a few words" maxLength={80} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="review-body">Review</Label>
                <Textarea
                  id="review-body"
                  name="body"
                  rows={5}
                  maxLength={2000}
                  placeholder="What did you like or dislike? How do you use it?"
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
            </form>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button type="submit" form="review-form" disabled={sending}>
                {sending && <Spinner data-icon="inline-start" />}
                Submit review
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
