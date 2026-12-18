# Legal pages: evidence, open questions and reviewer notes

This file backs the [Terms of service](../src/app/(store)/legal/terms/page.tsx) and the
[Privacy policy](../src/app/(store)/legal/privacy/page.tsx). Each statement on those pages is tied
to the code below. Both pages are **drafts**. Have a qualified lawyer, preferably one who practises
in Sri Lanka, review them before you rely on them for real customers.

Business details live in one file, [src/config/legal.ts](../src/config/legal.ts). Any value still
in `[square brackets]` appears **highlighted in amber** on the pages until you replace it.

Audit date: December 18, 2026, against commit `3cb159e` plus the uncommitted legal-page changes.

---

## 1. Evidence inventory

### What the service is and who can use it
| Finding | Evidence |
|---|---|
| Online store for phones and accessories, priced in LKR | [src/config/site.ts:4-13](../src/config/site.ts#L4-L13) |
| Delivers only inside Sri Lanka: country fixed to LK, one of 25 districts, 5-digit postal code | [src/lib/validation.ts:23-31](../src/lib/validation.ts#L23-L31) |
| Guest checkout needs only an email; signed-in orders use the account email | [src/server/actions/checkout.ts:62-63](../src/server/actions/checkout.ts#L62-L63) |
| No age check anywhere in sign-up or checkout | none found (see gap G4) |
| No AI or automated-decision features | none in dependencies or code |

### Accounts and authentication
| Finding | Evidence |
|---|---|
| Neon Auth (managed Better Auth): email and password, or Google | [src/lib/auth/server.ts](../src/lib/auth/server.ts), [auth-forms.tsx:144](../src/components/auth/auth-forms.tsx#L144), [:311](../src/components/auth/auth-forms.tsx#L311) |
| Sign-up requires ticking "I agree to the terms and privacy policy" | [auth-forms.tsx:281](../src/components/auth/auth-forms.tsx#L281), [:345](../src/components/auth/auth-forms.tsx#L345) |
| Email verification is used if Neon Auth requires it | [auth-forms.tsx:296](../src/components/auth/auth-forms.tsx#L296) |
| Password reset by email link, sent by Neon Auth, valid 1 hour | [auth-forms.tsx:386](../src/components/auth/auth-forms.tsx#L386) |
| Session cookie `__Secure-neon-auth.session_token` | [src/lib/auth/session.ts:23](../src/lib/auth/session.ts#L23) |
| Auth tables (column names checked, no values read): `user` (name, email, emailVerified, image), `account` (password hash, Google tokens), `session` (ipAddress, userAgent). Both stored sessions have an IP and user agent recorded. | `neon_auth` schema |
| Customers can change name and password; changing the password signs out other devices | [settings-forms.tsx:86](../src/components/account/settings-forms.tsx#L86), [:97](../src/components/account/settings-forms.tsx#L97) |
| Sign-in email can't be changed in the app ("Contact us") | [settings-forms.tsx:135](../src/components/account/settings-forms.tsx#L135) |
| Admin = emails listed in `ADMIN_EMAILS`; everyone else gets a 404 | [session.ts:26](../src/lib/auth/session.ts#L26), [:70](../src/lib/auth/session.ts#L70) |
| The proxy gates `/account` and `/admin` | [src/proxy.ts:13-29](../src/proxy.ts#L13-L29) |

### Orders, payment, delivery and refunds
| Finding | Evidence |
|---|---|
| The server re-prices from the database. If a price or stock level changed, the shopper is asked to review the cart. | [checkout.ts:134](../src/server/actions/checkout.ts#L134) |
| Limits: 30 lines, 10 per line, Rs. 10,000,000 per online order | [src/lib/checkout.ts:7-13](../src/lib/checkout.ts#L7-L13), [checkout.ts:163](../src/server/actions/checkout.ts#L163) |
| Stock held at checkout. Stripe page expires after 31 minutes, then the order is cancelled and restocked. | [checkout.ts:397](../src/server/actions/checkout.ts#L397), [services/orders.ts:65](../src/server/services/orders.ts#L65), [:115](../src/server/services/orders.ts#L115) |
| Sent to Stripe: email, order id and number, item names, photos, amounts. The delivery address is not sent. | [checkout.ts:356-366](../src/server/actions/checkout.ts#L356-L366) |
| Card brand and last 4 digits are saved in the order timeline | [services/orders.ts:55](../src/server/services/orders.ts#L55) |
| Only Stripe **test** keys are accepted | [services/stripe.ts:15](../src/server/services/stripe.ts#L15) |
| Webhook rejects missing or invalid signatures | [webhooks/stripe/route.ts:19-26](../src/app/api/webhooks/stripe/route.ts#L19-L26) |
| Shipping: Standard Rs. 450 (free from Rs. 25,000), Express Rs. 1,250 | [site.ts:39-46](../src/config/site.ts#L39-L46), [pricing.ts:23](../src/lib/pricing.ts#L23) |
| Tax is off unless the admin turns it on, and is shown as its own line | [pricing.ts:36](../src/lib/pricing.ts#L36), `store_settings` |
| Couriers: Domex, Pronto, Sri Lanka Post. The shipping email includes the tracking number. | [carriers.ts:5](../src/lib/carriers.ts#L5), [admin-orders.ts:138](../src/server/actions/admin-orders.ts#L138) |
| Admin status changes: paid or processing can be cancelled (automatic full refund plus email); shipped orders can't | [lib/orders.ts:33](../src/lib/orders.ts#L33), [admin-orders.ts:103](../src/server/actions/admin-orders.ts#L103), [:158](../src/server/actions/admin-orders.ts#L158) |
| Full or partial refunds go to the card through Stripe, with optional restock and an email | [admin-orders.ts:38](../src/server/actions/admin-orders.ts#L38), [:188](../src/server/actions/admin-orders.ts#L188) |
| **Customers cannot cancel a paid order or start a return in the app** | no such action exists |
| Storefront **promises 30-day free returns and a 1-year warranty** | [products/[slug]/page.tsx:40-41](../src/app/(store)/products/[slug]/page.tsx#L40-L41), [:179](../src/app/(store)/products/[slug]/page.tsx#L179), [hero.tsx:11](../src/components/home/hero.tsx#L11), [perks.tsx:7](../src/components/home/perks.tsx#L7) |
| Checkout says "By placing an order you agree to the terms" | [checkout-form.tsx:416](../src/components/checkout/checkout-form.tsx#L416) |
| Guest order access: email plus order number, or the token link in emails (18 random bytes) | [actions/orders.ts:23](../src/server/actions/orders.ts#L23), [checkout.ts:166](../src/server/actions/checkout.ts#L166), [emails.ts:170](../src/server/services/emails.ts#L170) |

### User content (reviews)
| Finding | Evidence |
|---|---|
| Only buyers can review (paid, not fully refunded, signed-in order), one review per product | [reviews.ts:13](../src/server/actions/reviews.ts#L13), [schema.ts:271](../src/db/schema.ts#L271) |
| 1–5 stars, title of 3–80 characters, body of 20–2,000 characters | [reviews.ts:55-63](../src/server/actions/reviews.ts#L55-L63) |
| Published immediately as "First L." with a "Verified purchase" badge | [reviews.ts:66](../src/server/actions/reviews.ts#L66), [:94](../src/server/actions/reviews.ts#L94) |
| Admin can hide or publish reviews; nobody can edit or delete them in the app | [admin-reviews.ts:16](../src/server/actions/admin-reviews.ts#L16) |
| Customers can't upload files. Only admins upload product photos to ImageKit. | [imagekit.ts:4](../src/server/services/imagekit.ts#L4), [admin-products.ts:23](../src/server/actions/admin-products.ts#L23) |

### Personal data stored, and where
| Data | Evidence |
|---|---|
| Orders: email, customer name, delivery address (JSON), totals, tracking, Stripe ids, access token | [schema.ts:150-179](../src/db/schema.ts#L150-L179) |
| Customer profile: saved address, email preferences (restock defaults **on**, newsletter off) | [schema.ts:293-300](../src/db/schema.ts#L293-L300) |
| Wishlist | [schema.ts:276](../src/db/schema.ts#L276), [wishlist.ts:11](../src/server/actions/wishlist.ts#L11) |
| Email outbox: recipient, subject, preview, status, provider id | [schema.ts:328-339](../src/db/schema.ts#L328-L339) |
| Email types: order confirmation, shipped, delivered, refunded (plus password reset from Neon Auth). There are **no marketing emails**. | [schema.ts:48](../src/db/schema.ts#L48) |
| Resend sandbox: only the owner's inbox receives mail, the rest stays "logged" | [emails.ts:14](../src/server/services/emails.ts#L14), [:116](../src/server/services/emails.ts#L116) |
| Signed-in customers see their order emails on the account order page | [account/orders/[orderNumber]/page.tsx:29](../src/app/(store)/account/orders/[orderNumber]/page.tsx#L29) |
| Admin account list reads only profile columns, never tokens or passwords | [accounts.ts:31-42](../src/server/queries/accounts.ts#L31-L42) |
| Database: Neon, AWS `us-east-2`. Server code runs in Vercel `iad1` (from the `x-vercel-id` header on the live site). | `.env.local` hostnames, live response headers |

### Browser storage, cookies and telemetry
| Finding | Evidence |
|---|---|
| Cart stored in `localStorage` (`crm-cart-v1`); wishlist mirror is not persisted | [cart.ts:24](../src/lib/client/cart.ts#L24), [wishlist.ts:12](../src/lib/client/wishlist.ts#L12) |
| Admin sidebar cookie | [ui/sidebar.tsx:85](../src/components/ui/sidebar.tsx#L85) |
| Anonymous visitors get **no cookies** (checked: no `Set-Cookie` on `/`, `/shop`, `/account`) | live site headers |
| Vercel Web Analytics and Speed Insights | [src/app/layout.tsx:57-58](../src/app/layout.tsx#L57-L58) |
| Fonts are self-hosted by `next/font`, so visitors make no requests to Google Fonts | [src/app/layout.tsx:4](../src/app/layout.tsx#L4) |
| Product images come from the ImageKit CDN | [image-loader.ts:4](../src/lib/image-loader.ts#L4) |
| No Sentry, ad pixels or other trackers installed | `package.json` |
| The home-page newsletter form stores and sends nothing | [newsletter-form.tsx:9](../src/components/home/newsletter-form.tsx#L9) |

### Suspension, termination and deletion
| Finding | Evidence |
|---|---|
| **No in-app account deletion.** "Request deletion" opens an email to `hello@example.com` promising deletion within 7 days, with orders kept without the name. | [settings-forms.tsx:225-234](../src/components/account/settings-forms.tsx#L225-L234) |
| Admin accounts can't be deleted from the app | [settings-forms.tsx:211](../src/components/account/settings-forms.tsx#L211) |
| No suspend or ban tool (the `banned` column exists in Neon Auth but is unused) | none found |
| No data export feature | none found |
| No automatic deletion of orders, emails or hidden reviews | none found |

---

## 2. Open questions (gaps the code can't answer)

| # | Question | What the draft does now |
|---|---|---|
| G1 | Legal entity name (sole proprietor, partnership or company) and registration | Placeholder `[Legal entity name]` |
| G2 | Registered business address | Placeholder |
| G3 | Contact email for customers, returns and deletion requests | Placeholder. The site also still uses `hello@example.com` ([site.ts:32](../src/config/site.ts#L32), [settings-forms.tsx:232](../src/components/account/settings-forms.tsx#L232)). Replace those too. |
| G4 | Minimum age | **Assumption:** 18, or younger with a parent's or guardian's permission |
| G5 | Governing law and courts | **Assumption:** Sri Lanka; courts of Colombo |
| G6 | Return policy: do you really pay for return shipping ("Send it back for free")? Who arranges it? | Written as promised on the storefront: 30 days, free, contact us |
| G7 | Warranty: 1 year from delivery for manufacturing defects; repair, replace or refund at whose choice? | Written as "we'll repair, replace or refund" |
| G8 | How long order, payment and email records are kept (tax law) | Placeholder `[Retention period, e.g. 7 years]` |
| G9 | Liability cap (amount paid for the order) and wording | Draft standard consumer wording; needs a lawyer |
| G10 | Should deleting an account also remove reviews and the wishlist, and is the email kept on anonymised orders? | Draft repeats only what the settings page promises |

---

## 3. Reviewer notes

**Terms of service**
- The **Test mode** section shows while `legalConfig.testMode` is `true`. Turn it off only when real payments start. That also requires changing [stripe.ts:15](../src/server/services/stripe.ts#L15), which accepts test keys only.
- **Indemnification is left out on purpose.** This is a consumer store, and consumer indemnities are often unenforceable or unfair. Add one only if your lawyer advises it.
- **"We may suspend or close an account"** is a manual process (database work), because there is no suspend tool.
- **Return, warranty and liability wording** are business and legal choices (G6, G7, G9). Statutory consumer rights in Sri Lanka (the Consumer Affairs Authority Act) may override parts of them.
- The section anchor `#shipping` must stay. The footer and product pages link to it ([site.ts:31](../src/config/site.ts#L31), [products/[slug]/page.tsx:179](../src/app/(store)/products/[slug]/page.tsx#L179)).

**Privacy policy**
- **Legal bases** ("why we process") are written in general terms. Check them against Sri Lanka's Personal Data Protection Act, No. 9 of 2022, and whether and when its obligations apply to you.
- **Session IP and user agent** are recorded by Neon Auth, not by our code, but they sit in our database.
- **"Back in stock" emails default to on** ([schema.ts:299](../src/db/schema.ts#L299)). Before ever sending marketing email, make it opt-in and add an unsubscribe link. The policy promises to update first.
- **The home-page newsletter box** stores nothing, and the policy says so. Consider removing the box, or connecting it properly and updating the policy.
- **"Ask us for a copy, correction or deletion"** is a manual commitment, because there is no export tool. Make sure someone answers the contact inbox.
- **Retention** (G8): nothing deletes old orders, email records or hidden reviews automatically. If you set a period, you'll need a cleanup job to honour it.
- **Providers and data locations** were correct on the audit date. Re-check if you change providers, regions, or add Sentry or any other tracker.

**Before publishing:** fill in every highlighted placeholder, answer G1–G10, then have a qualified lawyer review both pages.
