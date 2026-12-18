import type { Metadata } from "next"
import Link from "next/link"

import { ContactEmail, ExternalLink, Fill, LegalList, LegalPage, Term } from "@/components/store/legal-page"
import { legalConfig as legal } from "@/config/legal"
import { siteConfig } from "@/config/site"
import { CARRIERS } from "@/lib/carriers"

export const metadata: Metadata = { title: "Privacy policy" }

/*
 * Every statement here describes what the code actually does; docs/legal-review.md lists the code
 * behind each one and the assumptions still to confirm. Business details come from src/config/legal.ts.
 */

const internal = "text-foreground underline underline-offset-4 hover:text-brand"

export default function PrivacyPage() {
  const sections = [
    {
      id: "who",
      title: "Who we are",
      body: (
        <p>
          {siteConfig.name} is run by <Fill value={legal.entityName} />, <Fill value={legal.businessAddress} /> (“we”,
          “us”). We decide how the personal data described here is used. Questions about this policy or your data go to{" "}
          <ContactEmail />.
        </p>
      ),
    },
    {
      id: "collect",
      title: "What we collect",
      body: (
        <>
          <LegalList>
            <li>
              <Term>Your account.</Term> Your name, email address and password when you sign up with email. The password
              is stored in hashed form by our sign-in provider, and we never see it. If you sign in with Google instead,
              we receive your name, email address and profile picture from Google, and our sign-in provider keeps the
              sign-in tokens Google issues.
            </li>
            <li>
              <Term>Sign-in sessions.</Term> Each time you sign in, our sign-in provider records the session together with
              your IP address and browser details, and sets a cookie that keeps you signed in.
            </li>
            <li>
              <Term>Your orders.</Term> Your email address, the recipient&apos;s name and the delivery address (street,
              apartment or landmark if given, city or town, district and postal code); what you ordered, the prices,
              delivery method and totals; the order&apos;s status history; the courier and tracking number; and payment
              references from Stripe, including the card brand and its last four digits. Each order also gets a private
              link code so it can be viewed without an account.
            </li>
            <li>
              <Term>Account extras.</Term> If you choose to save them: a default delivery address, your email preferences
              and your wishlist.
            </li>
            <li>
              <Term>Reviews.</Term> The rating, title and text of reviews you post, linked to your account and shown
              publicly with your first name and the initial of your last name.
            </li>
            <li>
              <Term>Emails we send you.</Term> A record of each order email: who it went to, its subject, a short preview
              and whether it was delivered.
            </li>
            <li>
              <Term>Your cart.</Term> Kept in your browser&apos;s storage on your own device. We receive its contents only
              when you check out.
            </li>
            <li>
              <Term>Usage and performance.</Term> Pages viewed, the site you came from, your approximate location, and
              your browser, operating system and device type, collected by Vercel Web Analytics; and page-speed
              measurements, collected by Vercel Speed Insights. See{" "}
              <a href="#cookies" className={internal}>
                Cookies and similar technologies
              </a>
              .
            </li>
          </LegalList>
          <p>
            We don&apos;t collect your card number or security code (you enter them on Stripe&apos;s page), and we
            don&apos;t ask for your phone number or date of birth. The newsletter sign-up box on our home page
            doesn&apos;t save the email address typed into it, and we don&apos;t send a newsletter.
          </p>
        </>
      ),
    },
    {
      id: "use",
      title: "How we use it",
      body: (
        <>
          <LegalList>
            <li>To create and run your account and sign you in.</li>
            <li>
              To take payment for your orders and to deliver, cancel, return or refund them, and to handle warranty
              claims.
            </li>
            <li>
              To send emails about your orders (confirmation, shipping with tracking, delivery and refunds) and about your
              account (password resets and, where required, confirming your email address). These are part of the
              service, so they can&apos;t be turned off.
            </li>
            <li>
              To show your order history, tracking and order emails, to let you view an order as a guest, to fill in
              checkout with your saved address and to keep your wishlist.
            </li>
            <li>To publish your reviews on product pages.</li>
            <li>To keep the store secure and prevent fraud and misuse.</li>
            <li>To understand, in aggregate, how the store is used and how fast it loads, so we can improve it.</li>
            <li>To keep the sales records the law requires.</li>
          </LegalList>
          <p>
            We process your data because we need it to provide what you ask for (your account and your orders), because
            the law requires it (sales records), because we have a legitimate interest in keeping the store secure and
            improving it, or because you chose it (optional email preferences).
          </p>
          <p>
            Your account settings let you turn “Back in stock &amp; price drops” and newsletter emails on or off, and we
            save that choice. We don&apos;t send either of these emails at the moment; before we start, we&apos;ll update
            this policy. We don&apos;t sell your personal data, show advertising, or make automated decisions that affect
            you.
          </p>
        </>
      ),
    },
    {
      id: "sharing",
      title: "Who we share it with",
      body: (
        <>
          <p>We use these service providers to run the store. Each receives only what it needs:</p>
          <LegalList>
            <li>
              <Term>Neon</Term> (part of Databricks) hosts our database and our sign-in service, so it stores all the data
              described above (<ExternalLink href="https://www.databricks.com/legal/privacynotice">privacy notice</ExternalLink>).
            </li>
            <li>
              <Term>Vercel</Term> hosts the website and provides Web Analytics and Speed Insights (
              <ExternalLink href="https://vercel.com/legal/privacy-notice">privacy notice</ExternalLink>).
            </li>
            <li>
              <Term>Stripe</Term> processes payments and refunds. It receives your email address, the order number, the
              items and the amounts from us, and collects your card details directly on its page (
              <ExternalLink href="https://stripe.com/privacy">privacy policy</ExternalLink>).
            </li>
            <li>
              <Term>Resend</Term> delivers our emails and receives each email&apos;s address and content (
              <ExternalLink href="https://resend.com/legal/privacy-policy">privacy policy</ExternalLink>).
            </li>
            <li>
              <Term>ImageKit</Term> stores and serves our product photos. Your browser loads the photos from ImageKit, which
              sees the usual request details such as your IP address (
              <ExternalLink href="https://imagekit.io/privacy-policy">privacy policy</ExternalLink>).
            </li>
            <li>
              <Term>Google</Term>, only if you choose to sign in with Google (
              <ExternalLink href="https://policies.google.com/privacy">privacy policy</ExternalLink>).
            </li>
            <li>
              <Term>Couriers</Term> ({new Intl.ListFormat("en").format(CARRIERS)}) receive the recipient&apos;s name,
              the delivery address and the parcel details needed to deliver your order.
            </li>
          </LegalList>
          <p>
            Our own staff can see orders, customers&apos; names, email addresses and delivery addresses, and the list of
            accounts, so that they can run the store. Staff tools never show passwords or sign-in tokens. We may also
            disclose data when the law requires it.
          </p>
        </>
      ),
    },
    {
      id: "transfers",
      title: "Where your data is stored",
      body: (
        <p>
          Our database is hosted by Neon in the United States (AWS, US East), and the website&apos;s server code runs on
          Vercel in the United States (Washington, D.C.), with pages delivered through Vercel&apos;s worldwide network. So
          your data is stored and processed outside {siteConfig.country.name}. Stripe, Resend, ImageKit and Google
          process data in their own locations, as described in their privacy policies.
        </p>
      ),
    },
    {
      id: "cookies",
      title: "Cookies and similar technologies",
      body: (
        <>
          <LegalList>
            <li>
              <Term>Sign-in cookies</Term> (names starting with __Secure-neon-auth) keep you signed in. They&apos;re set
              only when you sign in, and the account area can&apos;t work without them.
            </li>
            <li>
              <Term>Your cart</Term> is kept in your browser&apos;s local storage, so it&apos;s still there when you come
              back.
            </li>
            <li>
              <Term>Staff only:</Term> in the admin area, a cookie remembers whether the sidebar is open.
            </li>
            <li>
              <Term>Vercel Web Analytics</Term> doesn&apos;t use third-party cookies. It recognises a visit from a hash of
              the request and discards visit data after 24 hours (
              <ExternalLink href="https://vercel.com/docs/analytics/privacy-policy">details</ExternalLink>).{" "}
              <Term>Vercel Speed Insights</Term> isn&apos;t tied to individual visitors or IP addresses (
              <ExternalLink href="https://vercel.com/docs/speed-insights/privacy-policy">details</ExternalLink>).
            </li>
          </LegalList>
          <p>We don&apos;t use advertising cookies or track you across other websites.</p>
        </>
      ),
    },
    {
      id: "security",
      title: "How we protect it",
      body: (
        <>
          <LegalList>
            <li>The website is served over encrypted connections (HTTPS).</li>
            <li>Card details are entered on Stripe&apos;s page and never reach our servers.</li>
            <li>
              Passwords are stored only in hashed form by our sign-in provider. Our staff tools never read passwords or
              sign-in tokens.
            </li>
            <li>Only named staff accounts can open the admin area, and that is checked on every admin page and action.</li>
            <li>
              A guest order can only be opened with the private link from its emails, or with both its email address and
              order number.
            </li>
            <li>We check the signature on every payment notification from Stripe before acting on it.</li>
            <li>Changing your password signs you out on your other devices.</li>
          </LegalList>
          <p>
            No system is completely secure. If you think your account or data has been misused, contact us straight away.
          </p>
        </>
      ),
    },
    {
      id: "retention",
      title: "How long we keep it",
      body: (
        <LegalList>
          <li>
            <Term>Account and profile:</Term> until you ask us to delete your account.
          </li>
          <li>
            <Term>Orders</Term> (including guest orders and unpaid checkouts, which are cancelled after about 30
            minutes), with their payment records and email records: <Fill value={legal.orderRecordRetention} />. If you
            delete your account, your past orders are kept without your name.
          </li>
          <li>
            <Term>Reviews:</Term> while they&apos;re published, until you ask us to take them down.
          </li>
          <li>
            <Term>Sign-in sessions:</Term> until you sign out or the session expires.
          </li>
          <li>
            <Term>Analytics:</Term> Vercel discards visit data after 24 hours and keeps only aggregated statistics.
          </li>
        </LegalList>
      ),
    },
    {
      id: "rights",
      title: "Your choices and rights",
      body: (
        <>
          <LegalList>
            <li>
              <Term>See your data.</Term> Your account shows your orders, their timelines and emails, your wishlist and
              your settings.
            </li>
            <li>
              <Term>Correct it.</Term> Change your name, password and saved address in{" "}
              <Link href="/account/settings" className={internal}>
                account settings
              </Link>
              . To change your sign-in email, contact us.
            </li>
            <li>
              <Term>Choose your emails.</Term> Turn the optional email types on or off in account settings. Order emails
              are always sent.
            </li>
            <li>
              <Term>Delete your account.</Term> Choose Request deletion in account settings, or email us from your sign-in
              address. We&apos;ll delete your account and profile within 7 days. Past orders are kept, without your name,
              for our records.
            </li>
            <li>
              <Term>Ask us.</Term> Email <ContactEmail /> to ask what data we hold about you, for a copy of it, or to
              correct or delete it. If you checked out as a guest, write from the email address you used and include your
              order number.
            </li>
          </LegalList>
          <p>If you&apos;re not happy with our answer, you can complain to the data protection authority in your country.</p>
        </>
      ),
    },
    {
      id: "children",
      title: "Children",
      body: (
        <p>
          The store is for people aged {legal.minimumAge} or over, or younger people shopping with a parent&apos;s or
          guardian&apos;s permission. We don&apos;t knowingly collect data from children without that permission. If you
          think a child has given us their data, contact us and we&apos;ll delete it.
        </p>
      ),
    },
    {
      id: "changes",
      title: "Changes to this policy",
      body: (
        <p>
          We&apos;ll update this policy when the way we handle data changes, for example if we start sending newsletters.
          The date at the top shows when it last changed.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact us",
      body: (
        <p>
          Email <ContactEmail />, or write to <Fill value={legal.entityName} />, <Fill value={legal.businessAddress} />.
        </p>
      ),
    },
  ]

  return (
    <LegalPage
      title="Privacy policy"
      updated={legal.privacyUpdated}
      intro={
        <p>
          This policy explains what personal data {siteConfig.name} collects when you use our website, why we collect
          it, who we share it with, how long we keep it and the choices you have.
        </p>
      }
      sections={sections}
    />
  )
}
