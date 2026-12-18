import type { Metadata } from "next"
import Link from "next/link"

import { ContactEmail, ExternalLink, Fill, LegalList, LegalPage, Term } from "@/components/store/legal-page"
import { legalConfig as legal } from "@/config/legal"
import { siteConfig } from "@/config/site"
import { CARRIERS } from "@/lib/carriers"
import { MAX_LINES, MAX_ORDER_CENTS, MAX_PER_LINE } from "@/lib/checkout"
import { formatPrice } from "@/lib/money"
import { shippingSummary } from "@/lib/shipping-copy"

export const metadata: Metadata = { title: "Terms of service" }

/*
 * Every statement here describes how the store actually works; docs/legal-review.md lists the code
 * behind each one and the assumptions still to confirm. Business details come from src/config/legal.ts.
 */

const internal = "text-foreground underline underline-offset-4 hover:text-brand"
const couriers = new Intl.ListFormat("en", { type: "disjunction" }).format(CARRIERS)

export default function TermsPage() {
  const sections = [
    {
      id: "about",
      title: "About these terms",
      body: (
        <>
          <p>
            These terms apply when you use the {siteConfig.name} website, create an account or place an order. The store
            is run by <Fill value={legal.entityName} /> (“we”, “us”). Our{" "}
            <Link href="/legal/privacy" className={internal}>
              privacy policy
            </Link>{" "}
            explains how we handle your personal data.
          </p>
          <p>
            You accept these terms when you create an account (you&apos;re asked to agree to them when you sign up) or place
            an order (checkout says that placing an order means you agree to them). If you don&apos;t agree, please
            don&apos;t use the store.
          </p>
          <p>
            Nothing in these terms takes away rights you have under the consumer protection laws of{" "}
            {legal.governingLaw} that can&apos;t be excluded by agreement.
          </p>
        </>
      ),
    },
    ...(legal.testMode
      ? [
          {
            id: "test-mode",
            title: "Test mode",
            body: (
              <>
                <p>The store is currently running in test mode. While it does:</p>
                <LegalList>
                  <li>
                    Payments run in Stripe&apos;s test mode. Only Stripe&apos;s test cards are accepted and no real card is
                    ever charged.
                  </li>
                  <li>
                    Orders are demonstrations: nothing is shipped and no money changes hands. The delivery, return,
                    refund and warranty terms below describe how the store handles real orders.
                  </li>
                  <li>
                    Order emails are saved with your order (signed-in customers can read them on the order page in their
                    account), but they&apos;re only delivered to the store owner&apos;s inbox, not to yours.
                  </li>
                </LegalList>
                <p>When the store starts taking real payments, we&apos;ll remove this section and update the date above.</p>
              </>
            ),
          },
        ]
      : []),
    {
      id: "eligibility",
      title: "Who can shop with us",
      body: (
        <LegalList>
          <li>
            You must be {legal.minimumAge} or older to create an account or place an order, or have the permission of a
            parent or guardian who accepts these terms for you.
          </li>
          <li>
            We deliver only to addresses in {siteConfig.country.name}: checkout asks for one of the country&apos;s 25
            districts and a 5-digit postal code.
          </li>
          <li>You don&apos;t need an account to shop. You can check out as a guest with your email address.</li>
        </LegalList>
      ),
    },
    {
      id: "accounts",
      title: "Your account",
      body: (
        <LegalList>
          <li>
            You can sign up with your email address and a password, or with your Google account. If you use Google,
            Google&apos;s own terms also apply to that sign-in.
          </li>
          <li>
            Keep your password private. You&apos;re responsible for what happens in your account, so tell us straight
            away at <ContactEmail /> if you think someone else has used it. Changing your password signs you out on your
            other devices.
          </li>
          <li>
            Keep your details accurate. You can change your name, password, saved address and email preferences in{" "}
            <Link href="/account/settings" className={internal}>
              account settings
            </Link>
            . To change the email address you sign in with, contact us.
          </li>
          <li>The store&apos;s admin area is for our staff only.</li>
        </LegalList>
      ),
    },
    {
      id: "orders",
      title: "Products, prices and orders",
      body: (
        <LegalList>
          <li>
            Prices are in Sri Lankan rupees (LKR). Delivery and any tax are added at checkout and shown before you pay.
          </li>
          <li>
            When you place an order we check prices and stock again. If a price has changed or an item has sold out since
            you added it to your cart, we stop and ask you to review your cart before you pay.
          </li>
          <li>
            An online order can include up to {MAX_LINES} different items, up to {MAX_PER_LINE} of each, and come to at
            most {formatPrice(MAX_ORDER_CENTS)}. For larger orders, contact us.
          </li>
          <li>
            We may cancel an order and refund it in full if we can&apos;t fulfil it, for example because of an obvious
            pricing error or suspected fraud. We&apos;ll email you if we do.
          </li>
        </LegalList>
      ),
    },
    {
      id: "payment",
      title: "Payment",
      body: (
        <LegalList>
          <li>
            You pay by card on Stripe&apos;s secure checkout page. Your card details go to Stripe, never to us: we receive
            confirmation of the payment, with the card brand and its last four digits. Stripe&apos;s own terms and{" "}
            <ExternalLink href="https://stripe.com/privacy">privacy policy</ExternalLink> apply to how it handles your
            payment.
          </li>
          <li>
            When you continue to payment, the items are held for you for about 30 minutes. If you go back from
            Stripe&apos;s page or don&apos;t finish paying in that time, the order is cancelled, nothing is charged and the
            items are released.
          </li>
          <li>
            Your order is confirmed when the payment succeeds. We then mark it paid and email you a confirmation with your
            order number.
          </li>
        </LegalList>
      ),
    },
    {
      id: "shipping",
      title: "Shipping and returns",
      body: (
        <>
          <p>
            <Term>Delivery.</Term> We deliver anywhere in {siteConfig.country.name}. {shippingSummary} Delivery times are
            estimates, not guarantees.
          </p>
          <p>
            <Term>Tracking.</Term> When your order ships, we email you the courier ({couriers}) and your tracking number.
            You can follow the order in your account or, as a guest, on{" "}
            <Link href="/orders/lookup" className={internal}>
              Track an order
            </Link>{" "}
            with your email address and order number, or through the link in your order emails.
          </p>
          <p>
            <Term>Returns.</Term> You can return any item within {legal.returnDays} days of delivery for a full refund.
            Items should be unused and in their original packaging. Returns are free: email <ContactEmail /> with your
            order number and we&apos;ll tell you how to send the item back.
          </p>
          <p>
            <Term>Refunds.</Term> Once we&apos;ve received and checked a returned item, we refund it to the card you paid
            with, through Stripe, and email you. Refunds usually take 5–10 business days to show on your statement,
            depending on your bank.
          </p>
        </>
      ),
    },
    {
      id: "cancellations",
      title: "Cancellations and refunds",
      body: (
        <LegalList>
          <li>
            You can&apos;t cancel a paid order from the website. Contact us as soon as you can: if it hasn&apos;t shipped
            yet, we&apos;ll cancel it and refund the full amount to your card.
          </li>
          <li>
            Once an order has shipped it can&apos;t be cancelled, but you can return it (see{" "}
            <a href="#shipping" className={internal}>
              Shipping and returns
            </a>
            ).
          </li>
          <li>
            We may refund part of an order, for example if one item can&apos;t be supplied. Every refund is emailed to you
            and shown on your order page.
          </li>
        </LegalList>
      ),
    },
    {
      id: "warranty",
      title: "Warranty",
      body: (
        <>
          <p>
            Every product comes with a {legal.warrantyMonths / 12}-year warranty against manufacturing defects, starting
            from delivery. If a product develops a fault, contact us with your order number and we&apos;ll repair it,
            replace it or refund it.
          </p>
          <p>This warranty is in addition to your rights under consumer protection law.</p>
        </>
      ),
    },
    {
      id: "reviews",
      title: "Reviews",
      body: (
        <>
          <p>
            If you bought a product with your account, you can review it once with a star rating, a title and a written
            review. Reviews are published on the product page straight away, with your first name, the initial of your
            last name and a “Verified purchase” label.
          </p>
          <LegalList>
            <li>Keep reviews honest and about the product.</li>
            <li>
              Don&apos;t include personal information about anyone, offensive or unlawful content, advertising or links.
            </li>
          </LegalList>
          <p>
            You own your review. By posting it, you allow us to show it, with its rating and your public name, on our
            store for as long as it is published, free of charge.
          </p>
          <p>
            You can&apos;t edit or remove a review yourself once it&apos;s posted. Contact us and we&apos;ll take it down.
            We may also hide reviews that break these rules.
          </p>
        </>
      ),
    },
    {
      id: "acceptable-use",
      title: "Using the store fairly",
      body: (
        <>
          <LegalList>
            <li>
              Don&apos;t try to get into other people&apos;s accounts or orders, the admin area or our systems.
            </li>
            <li>Don&apos;t try to get around the store&apos;s limits or interfere with how it works.</li>
            <li>Don&apos;t place orders with a card you aren&apos;t authorised to use, or use the store for fraud.</li>
          </LegalList>
          <p>If you break these rules, we may cancel the orders involved (with a refund) and close your account.</p>
        </>
      ),
    },
    {
      id: "content",
      title: "Our content",
      body: (
        <p>
          The {siteConfig.name} name and logo, and the website&apos;s design, text and photos, belong to us or are used
          with permission. You may use the website to shop and share links to it, but not copy or reuse its content for
          other purposes without our written permission. Product names and brands belong to their owners.
        </p>
      ),
    },
    {
      id: "third-parties",
      title: "Other services",
      body: (
        <>
          <p>Some parts of the store are provided by other companies, whose own terms also apply:</p>
          <LegalList>
            <li>
              <Term>Stripe</Term> processes card payments and refunds.
            </li>
            <li>
              <Term>Google</Term> provides “Sign in with Google” (
              <ExternalLink href="https://policies.google.com/terms">Google&apos;s terms</ExternalLink>).
            </li>
            <li>
              <Term>Couriers</Term> ({couriers}) deliver orders and run their own tracking.
            </li>
          </LegalList>
          <p>We aren&apos;t responsible for other websites that the store links to.</p>
        </>
      ),
    },
    {
      id: "disclaimers",
      title: "Disclaimers",
      body: (
        <p>
          We work to keep the store available and its information accurate, but we can&apos;t promise it will always be
          available, uninterrupted or free of errors. Apart from the promises in these terms, including the warranty, and
          your rights under law, the website is provided “as is”.
        </p>
      ),
    },
    {
      id: "liability",
      title: "Limitation of liability",
      body: (
        <LegalList>
          <li>
            We&apos;re responsible for loss you suffer that is a foreseeable result of us breaking these terms or failing to
            use reasonable care. We&apos;re not responsible for loss that wasn&apos;t foreseeable.
          </li>
          <li>
            For anything relating to an order, our total liability is limited to the amount you paid for that order.
          </li>
          <li>
            Nothing in these terms limits our liability for death or personal injury caused by our negligence, for fraud,
            or for anything else that can&apos;t be limited by law.
          </li>
        </LegalList>
      ),
    },
    {
      id: "closing",
      title: "Closing your account",
      body: (
        <LegalList>
          <li>
            You can stop using the store at any time. To delete your account, choose Request deletion in{" "}
            <Link href="/account/settings" className={internal}>
              account settings
            </Link>{" "}
            or email us from your sign-in address. We&apos;ll delete your account and profile within 7 days. Past orders
            are kept, without your name, for our records.
          </li>
          <li>
            We may suspend or close an account that breaks these terms, for example for fraud or abusive reviews.
          </li>
          <li>Orders placed before an account is closed are still covered by these terms.</li>
        </LegalList>
      ),
    },
    {
      id: "changes",
      title: "Changes to these terms",
      body: (
        <p>
          We may update these terms, for example when we add features or the law changes. The date at the top of this
          page shows when they last changed. An order is covered by the terms in force when you placed it.
        </p>
      ),
    },
    {
      id: "law",
      title: "Governing law and disputes",
      body: (
        <p>
          These terms are governed by the laws of {legal.governingLaw}. If you have a problem, please contact us first
          so we can try to put it right. If we can&apos;t settle a dispute that way, it will be decided by the courts of{" "}
          {legal.courts}, {legal.governingLaw}.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact us",
      body: (
        <p>
          {siteConfig.name} is run by <Fill value={legal.entityName} />, <Fill value={legal.businessAddress} />. Email us
          at <ContactEmail />, and include your order number if your question is about an order.
        </p>
      ),
    },
  ]

  return (
    <LegalPage
      title="Terms of service"
      updated={legal.termsUpdated}
      intro={
        <p>
          Please read these terms before you shop. They explain how ordering, payment, delivery, returns and your account
          work, and what we and you are responsible for.
        </p>
      }
      sections={sections}
    />
  )
}
