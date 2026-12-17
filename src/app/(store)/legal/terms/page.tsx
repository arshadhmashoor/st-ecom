import type { Metadata } from "next"

import { LegalPage } from "@/components/store/legal-page"

export const metadata: Metadata = { title: "Terms of service" }

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      updated="December 17, 2026"
      sections={[
        {
          id: "orders",
          title: "Orders and pricing",
          body: (
            <>
              <p>Prices are shown in US dollars. We confirm the final price, including shipping and any tax, before you pay.</p>
              <p>
                An order is accepted when payment succeeds. If an item sells out while you check out, we&apos;ll refund it
                in full and let you know by email.
              </p>
            </>
          ),
        },
        {
          id: "shipping",
          title: "Shipping and returns",
          body: (
            <>
              <p>
                We ship to addresses in the United States. Standard shipping costs $5.99 and takes 3–6 business days;
                it&apos;s free on orders over $100. Express costs $14.99 and takes 1–2 business days.
              </p>
              <p>
                You can return any item within 30 days of delivery for a full refund. Items should be unused and in
                their original packaging. Refunds go back to your original payment method within 5–10 business days.
              </p>
            </>
          ),
        },
        {
          id: "warranty",
          title: "Warranty",
          body: (
            <p>
              Every product carries a one-year warranty against manufacturing defects. Contact us with your order
              number and we&apos;ll repair, replace or refund it.
            </p>
          ),
        },
        {
          id: "accounts",
          title: "Accounts",
          body: (
            <p>
              You&apos;re responsible for keeping your password safe. You can delete your account at any time from
              your account settings; past orders are kept, without your name, for our records.
            </p>
          ),
        },
      ]}
    />
  )
}
