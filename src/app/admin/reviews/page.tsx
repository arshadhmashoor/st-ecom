import type { Metadata } from "next"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { ReviewsModeration } from "@/components/admin/reviews-moderation"
import { getAdminReviews } from "@/server/queries/admin"

export const metadata: Metadata = { title: "Reviews" }

export default async function AdminReviewsPage() {
  const reviews = await getAdminReviews()
  return (
    <>
      <AdminPageHeader
        title="Reviews"
        description="Only customers who bought a product can review it. Hidden reviews don't count toward its rating."
      />
      <ReviewsModeration reviews={reviews} />
    </>
  )
}
