"use client"

import { PenLineIcon, StarIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

/** "Write a review". Only verified buyers will be able to post once accounts are live. */
export function ReviewDialog({ productName }: { productName: string }) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [error, setError] = useState<string | null>(null)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="lg" className="h-11">
          <PenLineIcon data-icon="inline-start" />
          Write a review
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl font-normal">Review {productName}</DialogTitle>
          <DialogDescription>Reviews are open to customers who bought this product.</DialogDescription>
        </DialogHeader>
        <form
          id="review-form"
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            if (!rating) return setError("Choose a star rating.")
            if (String(data.get("body")).trim().length < 20) return setError("Tell us a little more (20 characters or more).")
            setError(null)
            setOpen(false)
            setRating(0)
            toast.success("Thanks for your review", {
              description: "Demo only: reviews from verified buyers are published after a quick check.",
            })
          }}
        >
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
                  <StarIcon className={cn("size-7 text-brand", (hover || rating) >= n ? "fill-brand" : "fill-transparent")} strokeWidth={1.5} />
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
            <Textarea id="review-body" name="body" rows={5} placeholder="What did you like or dislike? How do you use it?" />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="review-form">
            Submit review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
