import { BadgeCheckIcon, StarIcon } from "lucide-react"

import { ReviewDialog } from "@/components/product/review-dialog"
import { Rating } from "@/components/store/rating"
import { formatDate } from "@/lib/format"
import type { Product, Review } from "@/lib/types"
import { ratingBreakdown } from "@/server/queries/catalog"

export function ReviewsSection({ product, reviews }: { product: Product; reviews: Review[] }) {
  const breakdown = ratingBreakdown(product.ratingAvg, product.ratingCount)
  const max = Math.max(...breakdown.map((b) => b.count), 1)

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="container-page scroll-mt-32 py-16 sm:py-20">
      <div className="grid gap-12 lg:grid-cols-[20rem_1fr] lg:gap-16">
        <div className="space-y-6">
          <div>
            <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">Reviews</p>
            <h2 id="reviews-title" className="mt-2 text-3xl sm:text-4xl">
              What customers say
            </h2>
          </div>
          <div className="flex items-end gap-4">
            <p className="font-heading text-6xl leading-none">{product.ratingAvg.toFixed(1)}</p>
            <div className="space-y-1 pb-1">
              <Rating value={product.ratingAvg} />
              <p className="text-sm text-muted-foreground">{product.ratingCount.toLocaleString("en-US")} reviews</p>
            </div>
          </div>
          <ul className="space-y-2" aria-label="Rating breakdown">
            {breakdown.map((b) => (
              <li key={b.stars} className="flex items-center gap-3 text-sm">
                <span className="flex w-8 items-center gap-0.5 tabular-nums">
                  {b.stars}
                  <StarIcon className="size-3.5 fill-brand text-brand" />
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${(b.count / max) * 100}%` }} />
                </span>
                <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">{b.count}</span>
              </li>
            ))}
          </ul>
          <ReviewDialog productId={product.id} productName={product.name} />
        </div>

        <div>
          {reviews.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
              No written reviews yet. Bought one? Be the first to share what you think.
            </p>
          ) : (
            <p className="mb-2 text-sm text-muted-foreground">
              Showing {reviews.length} of {product.ratingCount.toLocaleString("en-US")} reviews, newest first
            </p>
          )}
          <ul className="divide-y divide-border">
            {reviews.map((r) => (
              <li key={r.id} className="space-y-2.5 py-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Rating value={r.rating} />
                  <time dateTime={r.createdAt} className="text-xs text-muted-foreground">
                    {formatDate(r.createdAt)}
                  </time>
                </div>
                <h3 className="font-sans text-base font-medium tracking-normal">{r.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{r.body}</p>
                <p className="flex items-center gap-2 text-xs">
                  <span className="font-medium">{r.author}</span>
                  {r.verified && (
                    <span className="flex items-center gap-1 text-emerald-700">
                      <BadgeCheckIcon className="size-3.5" /> Verified purchase
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
