import type { Metadata } from "next"

import { LegalPage } from "@/components/store/legal-page"

export const metadata: Metadata = { title: "Privacy policy" }

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="December 17, 2026"
      sections={[
        {
          id: "collect",
          title: "What we collect",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li>Your name, email and shipping address when you place an order or create an account.</li>
              <li>Your order history, wishlist and reviews.</li>
              <li>Anonymous usage statistics (pages viewed, performance) to improve the store.</li>
            </ul>
          ),
        },
        {
          id: "payments",
          title: "Payments",
          body: (
            <p>
              Card details are entered on Stripe&apos;s secure checkout page and never reach our servers. We only
              receive a confirmation that the payment succeeded.
            </p>
          ),
        },
        {
          id: "use",
          title: "How we use it",
          body: (
            <p>
              To fulfil and deliver your orders, send order updates, answer your questions and, if you subscribe,
              send our monthly newsletter. We never sell your data.
            </p>
          ),
        },
        {
          id: "rights",
          title: "Your choices",
          body: (
            <p>
              You can update your details or delete your account from your account settings, and unsubscribe from
              emails with one click. Questions? Email hello@example.com.
            </p>
          ),
        },
      ]}
    />
  )
}
