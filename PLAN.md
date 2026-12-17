# Ceylon Royal Mobile: spec and implementation plan

_Formerly ST-ecom. Renamed on 2026-12-17, when the store became a phones and mobile accessories shop named after its logo. The repo, package and Vercel project keep the `st-ecom` names until the domain change in the final step (§5, step 27)._

## Context
A portfolio project: a polished, modern full-stack e-commerce app to show employers, with a **live Vercel URL and a public GitHub repo** from the first day.

Hard constraints:
- **$0 budget.** Free tiers only: Vercel Hobby, Neon Free, ImageKit Free, Resend Free, Sentry Developer, Stripe **test mode**.
- **About 1 year of hosting.**
- **Must-use stack:** Next.js, TypeScript, Tailwind, shadcn/ui, Neon (database and auth), ImageKit, Stripe. OpenAI is not used in v1.

This started as a greenfield build. A planning interview settled the scope below.

---

## 1. Spec summary

**Product:** Ceylon Royal Mobile, a single-brand, US-only (USD) store selling **mobile phones and mobile accessories**. The design direction is minimal luxe with royal black and gold brand surfaces, light theme only (see §4). No site-wide demo banner (the user asked for it to be removed).

**Departments** (8, each with subcategories; the source of truth is `src/config/categories.ts`):
- **Phones & Tablets:** smartphones, tablets, feature phones, stylus pens.
- **Audio:** wireless earbuds (AirPods-style), headphones, headsets, wired earphones, Bluetooth speakers, woofers and subwoofers, microphones.
- **Charging & Power:** wall chargers, wireless chargers, car chargers, cables and adapters, power banks.
- **Cases & Protection:** phone cases and covers, tempered glass, camera lens protectors, tablet cases, tech pouches, cleaning and care kits.
- **Computer & Gaming:** keyboards, mice and mouse pads, webcams, USB hubs and docks, mobile gaming (controllers, triggers, cooling fans).
- **Wearables:** smartwatches, fitness bands, watch straps and chargers, smart trackers.
- **Storage:** memory cards, USB flash drives, portable SSDs, card readers and OTG adapters.
- **Mounts & Creator Gear:** car mounts, stands and holders, tripods and selfie sticks, gimbals, ring lights, phone grips.

**Users and roles:**
- **Guest:** browses, uses the cart, and checks out as a guest.
- **Customer:** gets an account, saved cart, wishlist, order history and reviews.
- **Admin:** has the private dashboard. There are no staff roles and no public admin demo; employers see the admin through README screenshots and a GIF.

**v1 in scope:**
- Auth: email/password and Google.
- Catalog with Postgres full-text search, typo tolerance and filters (including brand and compatible device).
- Product detail pages with an image gallery and short video clips.
- Product variants (color, plus one product-specific option such as compatible phone model, storage, cable length or wattage) with per-variant stock and SKU.
- Spec sheets (e.g. wattage, connector, battery mAh, Bluetooth version) and a "Compatible with" device list on each product.
- Cart for guests and users, merged at sign-in.
- Wishlist for signed-in users.
- Stripe Checkout (hosted), with guest checkout and fixed shipping rates. No tax by default: customers pay product prices plus shipping; an admin can switch tax on with a percentage (owner's decision, 2026-12-17).
- Orders with a status timeline and a carrier tracking number.
- Verified-purchase reviews.
- Admin:
  - product, variant, category and media management, with ImageKit uploads;
  - inventory;
  - orders (status, tracking, refunds);
  - review moderation;
  - customers;
  - email outbox;
  - core KPI analytics.
- Transactional emails with React Email and Resend. In sandbox they are delivered only to the owner's inbox, and every email is shown in an in-app outbox.

**Out of scope for v1:**
- All AI features (moved to v2; the design decisions are recorded in §9).
- Promo codes.
- Multi-vendor selling.
- Multi-currency.
- Live carrier rates and tracking.
- Customer-initiated returns.
- Staff role.
- Public admin demo.
- Live payments.

**Core flows:**
1. A visitor lands on home: hero, featured categories, a video showcase, new arrivals and best sellers. From there they go to `/shop` (filters and sort kept in the URL) or search with autocomplete. On a product page they pick a variant (e.g. color and phone model), check the specs and compatibility, and add to cart; the cart drawer opens.
2. Checkout: the server re-prices everything from the DB and reserves stock, then opens a Stripe Checkout session (30-minute expiry). On payment, a webhook marks the order paid, sends the email, and the success page shows the order.
3. A returning user signs in. Their guest cart merges into their account. They see orders with a tracking timeline, the wishlist and their order emails.
4. Guests look up an order with email and order number, or use the signed link in their email.
5. The admin updates order status (Paid → Processing → Shipped with carrier and tracking → Delivered). Each change appends a timeline event and sends an email. Refunds (full or partial) go through the Stripe API, with optional restock.

**Architecture:**
- Next.js 16.5 App Router with React Server Components (RSC) for reads.
- **Server Actions** for mutations, with zod validation and an auth/role check *inside every action*.
- Route Handlers only for:
  - auth;
  - the Stripe webhook;
  - ImageKit upload auth;
  - search suggestions;
  - the cron job.
- `src/proxy.ts` (it replaces `middleware.ts` in Next 16) redirects anonymous users away from `/account` and `/admin`. The real admin check runs in the admin layout and in every action.
- Data access is split into `src/server/queries` (reads) and `src/server/services` (domain logic, which is unit-testable).
- Money is stored as integer cents.
- Catalog and product pages are cached and revalidated by tag or path after admin edits. Cart, account and admin pages are always rendered fresh.
- UI state:
  - search, filters and pagination live in the URL;
  - cart and wishlist use `useOptimistic` with server actions;
  - no global client store.

**Integrations: what each owns:**

| Service | Owns |
|---|---|
| Neon Postgres (Drizzle) | All app data; full-text search (tsvector with pg_trgm) |
| Neon Auth (`@neon/auth`, Managed Better Auth 1.7) | Users and sessions (`neon_auth` schema); email/password and Google |
| ImageKit (`@imagekit/next`) | Media storage, CDN, image transforms and resizing, video delivery and thumbnails. Vercel's image optimizer is not used (Hobby allows only 5k a month). |
| Stripe (sandbox) | Hosted checkout, payments, refunds |
| Resend + React Email | Order emails, sandbox delivery to the owner only |
| Sentry, Vercel Analytics, Speed Insights | Errors and alerts, traffic, Core Web Vitals |
| GitHub Actions | CI: lint, typecheck, unit tests, build; E2E tests |

---

## 2. Data model (Drizzle, `public` schema)

- **profiles:** `id` (the Neon Auth user id, as text PK), `email`, `name`, `role` (`customer`|`admin`), timestamps.
  - A profile is created on first authenticated request by `ensureProfile()`.
  - Emails listed in `ADMIN_EMAILS` are auto-promoted to admin.
- **categories:** `id`, `parentId?` (two levels: department → subcategory), `name`, `slug` (unique across the tree), `description`, `imageUrl`, `sortOrder`.
  - Products belong to a subcategory; a department page lists the products of all its subcategories.
  - A category can't be deleted while it still has products or subcategories.
- **products:**
  - Fields: `id` (uuid), `slug` (unique), `name`, `shortDescription`, `description`, `categoryId`, `brand`, `status` (`draft`|`active`|`archived`), `basePriceCents`, `compareAtPriceCents?`, `tags text[]`, `optionLabel?` (what the variant option means: "Model", "Storage", "Length", "Wattage"), `specs jsonb` (ordered label/value pairs), `compatibleWith text[]` (device names, e.g. "iPhone 16 Pro", "Galaxy S25"), `featured`, `ratingAvg`, `ratingCount`, timestamps.
  - Search: a generated `searchVector tsvector` (name A; brand, tags and compatibleWith B; description C) with a GIN index, plus a trigram GIN index on `name`.
  - A product with orders is archived (soft delete); otherwise it is hard-deleted.
- **product_variants:** `id`, `productId`, `sku` (unique), `name` (e.g. "Black / iPhone 16 Pro"), `color?`, `colorHex?`, `option?` (the value for the product's `optionLabel`), `priceCents?` (overrides the base price), `stock int CHECK >= 0`, `isDefault`, `sortOrder`.
- **product_media:** `id`, `productId`, `variantId?`, `type` (`image`|`video`), `imagekitFileId`, `filePath`, `url`, `thumbnailUrl?`, `alt`, `width?`, `height?`, `sortOrder`.
- **carts:** `id` (uuid), `userId?` (unique), timestamps. A guest cart's id is kept in an httpOnly cookie.
- **cart_items:** `(cartId, variantId)` unique, `quantity`.
- **wishlist_items:** PK `(userId, productId)`, `createdAt`.
- **orders:**
  - Fields: `id`, `orderNumber` (unique, e.g. `CR-100231`), `userId?`, `email`, `status`, `subtotalCents`, `shippingCents`, `taxCents`, `totalCents`, `refundedCents`, `currency`, `stripeCheckoutSessionId` (unique), `stripePaymentIntentId?`, `shippingAddress jsonb`, `shippingMethod`, `carrier?`, `trackingNumber?`, `trackingUrl?`, `accessToken` (for guest links), `paidAt`, `shippedAt`, `deliveredAt`, timestamps.
  - Statuses: `pending` → `paid` → `processing` → `shipped` → `delivered`. An order can also become `cancelled`, `refunded` or `partially_refunded`.
  - Allowed transitions are defined in one tested function.
- **order_items:** `orderId`, `productId?`, `variantId?` (set null on delete), plus a **snapshot**: `productName`, `variantName`, `sku`, `imageUrl`, `unitPriceCents`, `quantity`.
- **order_events:** `orderId`, `status`, `note`, `actorId?`, `createdAt`. This drives the timeline.
- **inventory_adjustments:** `variantId`, `delta`, `reason` (`reserve`|`release`|`manual`|`refund_restock`), `orderId?`, `actorId?`, `createdAt`.
- **reviews:** `id`, `productId`, `userId`, `rating` (1–5), `title`, `body`, `status` (`published`|`hidden`), unique `(productId, userId)`.
  - Eligibility: the user has a paid-or-later order containing the product.
  - Rating aggregates are updated in the same transaction.
- **email_log** (the outbox): `id`, `to`, `subject`, `template`, `html`, `orderId?`, `userId?`, `status` (`sent`|`failed`|`logged`), `providerMessageId?`, `createdAt`.
- **stripe_events:** PK `eventId`, `type`, `processedAt`. Used for webhook idempotency.

**Inventory strategy (no overselling, and no frequent cron needed):**
1. At checkout start, a single DB transaction:
   - decrements stock conditionally (`UPDATE … SET stock = stock - q WHERE stock >= q`);
   - creates a `pending` order with its items and reservation adjustments.
2. The Stripe session is created with `expires_at` set to 30 minutes.
3. `checkout.session.completed` marks the order paid.
4. `checkout.session.expired` releases the stock and cancels the order.
5. A daily Vercel cron sweeps stale `pending` orders as a backstop.

---

## 3. Pages and routing (`src/app`)

- **Store (`(store)` group):**
  - `/` home
  - `/shop` (filters: department/subcategory, brand, price, color, compatible device, in-stock, rating; sorts: featured, newest, price, rating; 24 per page)
  - `/category/[slug]` (a department or a subcategory)
  - `/products/[slug]`
  - `/search?q=`
  - `/cart`
  - `/checkout/success?session_id=`
  - `/orders/lookup`
  - `/orders/[orderNumber]?token=` (guest view)
  - `/legal/privacy`, `/legal/terms` (with the demo disclaimer)
- **Auth (`(auth)` group):** `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`.
- **Account (signed-in users):** `/account`, `/account/orders`, `/account/orders/[orderNumber]` (timeline and that order's emails), `/account/wishlist`, `/account/settings` (profile, delete account).
- **Admin (admin role):** `/admin` (KPIs), `/admin/products`, `/admin/products/new`, `/admin/products/[id]`, `/admin/categories`, `/admin/inventory`, `/admin/orders`, `/admin/orders/[id]`, `/admin/reviews`, `/admin/customers`, `/admin/emails`.
- **API:** `/api/auth/[...path]`, `/api/webhooks/stripe`, `/api/imagekit/auth` (admins only), `/api/search/suggest`, `/api/cron/cleanup` (protected by `CRON_SECRET`).
- **SEO:**
  - `generateMetadata` and Open Graph images (via ImageKit transforms) for home, category and product pages;
  - Product JSON-LD with offers and aggregateRating;
  - `sitemap.ts`;
  - `robots.ts` (disallows `/admin`, `/account`, `/api`, `/cart`).

---

## 4. UI

- **Minimal luxe:** neutral palette, editorial serif display font with a sans body font, large imagery, generous whitespace. Light theme only (dark mode dropped 2026-12-09; the `.dark` tokens now style the royal-black brand surfaces).
- **Brand (Ceylon Royal Mobile):** gold lettering on royal black, taken from the logo.
  - The header, footer and mobile menu are royal black (`#0e0d0b`) with metallic gold. Everything between them follows the home page reference: warm ivory, cream and beige surfaces with antique-gold accents, and royal-black primary buttons.
  - The lockup is the logo's crown and CR monogram beside "CEYLON ROYAL" over a ruled "MOBILE", set in Cinzel (Roman capitals). Below 400px wide, only the name is shown. Headings use Fraunces; body text uses Geist.
  - On light backgrounds, gold text uses a deeper antique gold (`--brand`) so it passes WCAG AA.
  - Logo files: `public/brand/logo.png` (the original), `public/brand/monogram.png` (the crown and monogram cut out on transparent), plus `src/app/icon.png`, `apple-icon.png` and `favicon.ico` (tab and home-screen icons) and `opengraph-image.jpg` (the link preview on LinkedIn, WhatsApp and so on).
- **Home page reference:** `design/ui_design_ref.png`.
  - Imagery style: natural-light lifestyle photos of accessories (stands, wireless chargers, earbuds, headphones, watches) on wooden desks and in calm interiors.
  - Section rhythm: a wide hero image, a row of circular department thumbnails, two feature banners, a 4-up product row, a wide split image, a 3-up row, then a photo strip.
  - The brand surfaces (header, footer) stay royal black and gold.
  - **Built (2026-12-17):** the landing page, from top to bottom: lifestyle hero with stats, perks strip, department circles, two feature banners, best sellers, a "why us" story, shop-by-moment cards, new arrivals, a desk-setup banner, a community gallery and a newsletter band. Sections live in `src/components/home/`; the fake data is in `src/lib/mock/catalog.ts`.
  - Landing images are free-license photos from Unsplash, resized to at most 1024px and stored as WebP in `public/images/home/` (photographer credits in `public/images/home/CREDITS.md`). Vercel's image optimizer is never used: a custom `next/image` loader (`src/lib/image-loader.ts`) asks ImageKit's CDN to resize uploaded photos (`tr=w-…,q-…`) and serves the bundled sample photos as they are.
- **Full UI on sample data (built 2026-12-17):** every page in §3 now exists and runs on hard-coded sample data, so the whole product can be reviewed before the backend is wired.
  - Shop, category, search (typo correction and run-together words such as "powerbank"), product pages with variants and reviews, cart drawer and cart page, a simulated Stripe checkout and success page, guest order lookup, legal pages.
  - Sign-in, sign-up, forgot and reset password (forms only); account overview, orders, order detail, wishlist and settings.
  - Admin: dashboard (KPIs vs the previous period, revenue chart with a table view, top products, revenue by department, low stock, latest orders), products table and editor (variants, specs, drag-to-reorder media, simulated uploads), categories, inventory with inline stock edits, orders with status changes and refunds, reviews moderation, customers and the email outbox.
  - Sample data lives in `src/lib/mock/` (seeded, so it is the same on every render). Pages read it only through `src/server/queries/*`, which keep their signatures when Milestone 2 swaps them for Drizzle queries. Cart, wishlist and the last order are kept in the browser (localStorage) for now; every admin action shows a "demo only" toast.
  - Product photos are Unsplash images stored in `public/images/products/` (credits in its `CREDITS.md`).
- **Backend on real data (built 2026-12-17):** everything above now reads and writes Neon through Drizzle. `src/lib/mock/` only feeds the seed (`npm run db:seed`) and the landing-page imagery.
  - Catalog: one cached snapshot of active products (`"use cache"`, tag `catalog`) drives listings, filters, facets and the typo-tolerant search in memory. This replaces the planned Postgres full-text search: at this catalog size it is faster and costs no database time per keystroke. Every write that changes products, stock or ratings calls `updateTag("catalog")`.
  - Checkout (`src/server/actions/checkout.ts`): `/checkout` collects contact, US address and delivery. The server re-prices the cart from the database, refuses stale prices and sold-out lines (the browser cart repairs itself), takes stock with conditional updates in one transaction, and writes the order, line snapshots, `sale` stock adjustments, timeline and confirmation email. Until Stripe keys are added, the order is paid by a simulated test payment and no card details are collected. Guest checkout stays open (owner's decision, 2026-12-17); signed-in shoppers get the order in their account.
  - Accounts: orders, wishlist (`wishlist_items`), default address and email preferences (`customer_profiles`) are stored per account; the success page and guest order links use the order's secret token.
  - Reviews: verified purchases only (a paid order containing the product), one per account, published at once with the rating average updated in the same transaction; admins can hide and restore them.
  - Admin: product create/edit/duplicate/archive/delete with variants, specs and real ImageKit uploads (signed per file, deleted from ImageKit when no product uses them); inventory edits logged as adjustments; order status changes, partial and full refunds with optional restock; the email outbox with retry.
  - Categories stay defined in `src/config/categories.ts` (mirrored into the database by the seed), so menus and URLs are stable; the admin page shows them with live product counts instead of editing them.
  - Settings (`/admin/settings`): the tax switch and rate, cached for pages under the `settings` tag and read fresh by checkout.
  - Emails are recorded in `email_log` as "logged" until Resend is connected.
  - Verified with an end-to-end run through headless Edge (54 checks: guest and signed-in checkout, stale price and sold-out handling, reviews, product editing with uploads, inventory, order fulfilment and refunds, outbox), which removes everything it creates.
- **Responsive:** mobile-first and fully responsive. The admin area is desktop-first but usable on a tablet.
- **States:** every data view gets a skeleton `loading.tsx`, an `error.tsx` boundary, and a designed empty state (empty cart, no results, no orders, empty chat with suggestion chips).
- **shadcn components:** Sheet (cart drawer, mobile nav, chat), Dialog, Table (admin, built on TanStack Table), Form (react-hook-form + zod), Sonner toasts, Charts (admin analytics).

---

## 5. Implementation plan: milestones in priority order (deploy early, then push continuously)

**Package manager: npm** (pnpm is not installed). Node 22.22 is fine for Next 16. Check the latest package versions and CLI flags at install time (`--help` and the official docs); don't rely on memory.

### Phase 0: user setup tasks, done in parallel while scaffolding (about 30–45 minutes)
Create free accounts and keys. I'll provide a checklist and `.env.example`.

| Service | What to do |
|---|---|
| **Neon** | Create a project (AWS region). Enable Auth. Copy `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`. Create a `dev` branch. |
| **Stripe** | Use a sandbox. Copy the secret key. Install the Stripe CLI for local webhooks. |
| **ImageKit** | Copy the public key, private key and URL endpoint. |
| **Resend** | Copy an API key. Sandbox sender only. |
| **Google Cloud** | Create an OAuth client (free). Neon's shared Google client is for development only. |
| **Sentry** | Create a project and copy its DSN. |
| **GitHub and Vercel** | Create an empty GitHub repo. Connect Vercel to GitHub. |

### Milestone 1: live skeleton (goal: a URL to put on the CV within about 1 hour)
1. Run `npx create-next-app@latest .` with TypeScript, Tailwind, ESLint, App Router, `src/`, the `@/*` alias and npm. Then run `npx shadcn@latest init` and add the core components.
2. Design system:
   - Tailwind theme tokens: royal black and gold brand surfaces, ivory content surfaces (see §4);
   - `next/font`: Cinzel (wordmark), Fraunces (headings), Geist Sans (body);
   - `sonner` toasts (light theme only; see §4);
   - header with mega-nav, search and cart/wishlist icons; footer;
   - `src/config/site.ts` (brand "Ceylon Royal Mobile", nav, shipping rates) and `src/config/categories.ts` (the department tree).
3. `src/env.ts`: zod-validated environment variables, split into server-only and public.
4. A static home page placeholder. Then `git init`, first commit, push to GitHub, import into Vercel, and get the **URL live**.

### Milestone 2: data and catalog
5. Drizzle setup:
   - `src/db/schema/*` as described in §2;
   - `drizzle-kit` migrations;
   - the Neon serverless driver with a Pool, for transactions;
   - raw SQL migrations for `pg_trgm`, the generated tsvector and the GIN indexes.
6. Seed script `src/db/seed`:
   - the 8 departments and 41 subcategories from `src/config/categories.ts`;
   - about 60 products across them, with variants (color plus model, storage, length or wattage), spec sheets and compatibility lists;
   - product photos and short clips of phones and accessories from free-license sources (Unsplash/Pexels, credited in the README), uploaded to ImageKit by URL;
   - about 90 days of demo orders so the analytics have data.
7. Catalog:
   - Home sections: the layout is built (§4); swap the mock data in `src/lib/mock/catalog.ts` for database queries.
   - `/shop` and department/subcategory pages with a filter sidebar (a Sheet on mobile), URL state (`nuqs`) and pagination.
   - A desktop mega-nav showing each department's subcategories.
   - Search: `websearch_to_tsquery` with `ts_rank`, falling back to trigram matching for typos.
   - Autocomplete via `/api/search/suggest` and a Command palette.
   - Skeletons, empty states, error boundaries.
8. Product page:
   - Gallery (shadcn Carousel, thumbnails, zoom) and an ImageKit `<Video>` with a poster.
   - A variant picker (color swatches plus option chips for model, storage, length or wattage) that updates price, stock and images.
   - A specs table and a "Compatible with" list.
   - Reviews summary, related products, JSON-LD.

### Milestone 3: auth, cart and checkout (the core loop)
9. Neon Auth:
   - `src/lib/auth/server.ts` (`createNeonAuth`) and `client.ts` (`createAuthClient`);
   - `/api/auth/[...path]`;
   - custom shadcn forms for sign-in, sign-up and reset, plus Google;
   - `src/proxy.ts` with `auth.middleware`;
   - `src/lib/auth/session.ts`, with `getSession`, `requireUser`, `requireAdmin` and `ensureProfile`.
10. Cart service and actions:
    - add, update and remove, with stock caps;
    - a guest cart cookie, merged at sign-in;
    - a cart drawer and `/cart` with optimistic updates.
11. Checkout (`src/server/services/checkout.ts`):
    - re-price from the DB, reserve stock in a transaction, create the pending order;
    - create the Stripe Checkout Session with:
      - `price_data` line items, US shipping address collection and inline shipping options;
      - `customer_email` and the order id in metadata.
12. Stripe webhook `/api/webhooks/stripe`:
    - verify the raw-body signature;
    - insert into `stripe_events` for idempotency;
    - handle `checkout.session.completed`, `checkout.session.expired` and `charge.refunded`.

    Then build the success page and order pages.

### Milestone 4: admin
13. Admin shell: a shadcn Sidebar layout, with `requireAdmin` in the layout and in every action.
14. Products:
    - a TanStack data-table with search, status filter and pagination;
    - a create/edit form (react-hook-form + zod) with a variants editor;
    - a **media uploader**: direct-to-ImageKit uploads using `/api/imagekit/auth` tokens, a progress bar, drag-to-reorder (`@dnd-kit`), and size and type checks (images ≤ 10 MB, videos ≤ 50 MB, also enforced through ImageKit's `checks`);
    - deleting media also deletes it in ImageKit.
15. Categories CRUD. An inventory table with a low-stock filter and inline adjustments, which writes `inventory_adjustments`.
16. Orders:
    - a list with filters;
    - a detail page with the status-transition control, carrier and tracking fields, and the timeline;
    - a **refund dialog** (full or partial, via `stripe.refunds.create` with an idempotency key, plus optional restock).
17. Analytics dashboard (read the `dataviz` skill first):
    - KPI tiles for revenue, orders, AOV and new customers vs the previous period;
    - a revenue-over-time chart (shadcn chart/Recharts);
    - top products and categories, low stock, recent orders;
    - a date-range picker.

### Milestone 5: complete v1
18. Wishlist: a heart toggle on cards and product pages. Guests are prompted to sign in.
19. Reviews: an eligibility check, a form, the list on the product page, admin hide/show, and the rating aggregates.
20. Emails (`src/lib/email`):
    - React Email templates for order confirmation, shipped, delivered and refunded;
    - `sendEmail()` logs to `email_log` and sends through Resend to `EMAIL_DEV_RECIPIENT` in sandbox;
    - customers see their emails on the order page; the admin sees `/admin/emails`.
21. Guest order lookup and signed guest order links. Account settings, including account deletion (orders are anonymized).
22. Sentry (`@sentry/nextjs` wizard), `@vercel/analytics` and `@vercel/speed-insights`. A daily cleanup cron in `vercel.json`. SEO files.

### Milestone 6: quality and showcase
23. Vitest unit tests:
    - pricing and totals, and the free-shipping threshold;
    - the order status transition guard;
    - cart merge;
    - checkout re-pricing;
    - webhook idempotency, using signed test payloads from `stripe.webhooks.generateTestHeaderString`;
    - the zod schemas.
24. Playwright E2E:
    - browse → filter → product page → add to cart → checkout redirect to Stripe;
    - a simulated webhook → the order appears in the account;
    - sign-up and sign-in;
    - admin product create/edit (uploads mocked).
25. GitHub Actions:
    - lint, typecheck, Vitest and `next build` on every push and PR;
    - an E2E job using a Neon `ci` branch and Stripe sandbox secrets.
26. README: the live link, feature list, architecture diagram, tech stack, test card info, admin screenshots and GIF, local setup steps, and image credits. Lighthouse and accessibility pass.
27. **Final step, the owner's reminder: change the domain name.** Do this last, once everything else works. Changing the free `*.vercel.app` name means updating every place that stores the URL:
    - Vercel → project → Settings → Domains: add the new name (e.g. `ceylon-royal-mobile.vercel.app`) and make it the primary domain.
    - Vercel → Settings → Environment Variables: set `NEXT_PUBLIC_SITE_URL` to the new URL, then redeploy.
    - Stripe sandbox → Webhooks: point the endpoint at the new `/api/webhooks/stripe`.
    - Neon Auth trusted domains and the Google OAuth redirect URIs: add the new domain.
    - README: the live demo link. CV and LinkedIn: the new link.

---

## 6. Folder layout (representative)
```
src/
  app/(store)/… (auth)/… account/… admin/… api/… sitemap.ts robots.ts layout.tsx
  components/ui (shadcn) · components/store · components/admin · components/layout
  db/schema/*.ts · db/index.ts · db/migrations · db/seed
  lib/auth/{server,client,session}.ts · lib/stripe.ts · lib/imagekit.ts · lib/email/* · lib/money.ts
  server/queries/* · server/services/{cart,checkout,orders,inventory,reviews,analytics}.ts · server/actions/*
  config/{site,categories}.ts · env.ts · proxy.ts
```
**Libraries added beyond the stated stack (all free):**
- Database and auth: drizzle-orm/kit, @neondatabase/serverless, @neon/auth.
- Payments, media and email: stripe, @imagekit/next (and its server SDK for deletes), resend, @react-email/components.
- Forms and validation: zod, react-hook-form.
- UI: sonner, nuqs, @tanstack/react-table, recharts (through shadcn chart), @dnd-kit.
- Monitoring: @sentry/nextjs, @vercel/analytics, @vercel/speed-insights.
- Testing: vitest, @playwright/test.
- Utilities: server-only.

## 7. Environment variables
- `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `IMAGEKIT_PRIVATE_KEY`, `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY`, `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT`
- `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_DEV_RECIPIENT`
- `NEXT_PUBLIC_SITE_URL`
- `SENTRY_DSN`/`NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`
- `CRON_SECRET`, `ADMIN_EMAILS`

**Environments:**
- Local uses the Neon `dev` branch, with Stripe CLI forwarding webhooks.
- Production uses Vercel with the Neon `main` branch, plus a Stripe sandbox webhook endpoint pointing at `https://<app>.vercel.app/api/webhooks/stripe`.

---

## 8. Assumptions (no firm answer was given)
- **Brand:** "Ceylon Royal Mobile", matching the logo (renamed from ST-ecom on 2026-12-17). The repo, package and Vercel project keep the `st-ecom` names until the domain change (§5, step 27).
- **Catalog content:** seed data uses realistic but fictional brand and product names, so the demo never misstates a real product's specs or price. Real brands can be added from the admin.
- **Order numbers:** prefix `CR-`, from the logo's monogram.
- **Shipping:** Standard $5.99, free over $100; Express $14.99. US only. Defined in `config/site.ts`, so there is no shipping admin UI.
- **Tax:** off by default (owner's decision, 2026-12-17): customers pay product prices plus shipping. Admin → Settings has a switch and a rate (0–30%, two decimals) kept in the single-row `store_settings` table; when on, tax is charged on items plus shipping. Checkout reads the setting fresh and refuses an order whose total changed since the page loaded. Orders keep the tax they were charged; the seeded sample orders still carry the 7% they were generated with.
- **Neon Auth:** email verification is off for the demo. Password reset uses Neon Auth's built-in flow.
- **Wishlist:** signed-in users only, with no guest localStorage wishlist.
- **Analytics data:** the dashboard uses seeded demo orders, clearly marked as demo data.
- **Rate limiting:** no general rate limiting (there's no free Redis). Better Auth's built-in auth rate limits apply, and order lookup requires both the email and the order number.
- **Videos:** capped at 50 MB, and admin-only, to fit ImageKit's 3 GB storage and 500 video units a month.
- **Media sources:** seed photos and videos come from free-license sources, credited in the README. Landing page photos are from Unsplash (credits in `public/images/home/CREDITS.md`); no paid image API.
- **Next.js caching:** Next 16.5 is used with its default caching model plus tag/path revalidation. Cache Components is adopted only if it causes no friction.
- **Account deletion:** deletes the auth user and the profile. Orders are kept with `userId` set to null.

## 9. v2 (recorded, not built): AI features
- **Stack:** Vercel AI SDK (`ai`, `@ai-sdk/openai`) with OpenAI. Model IDs come from env (the current family is GPT-6).
- **Shopping assistant:** open to everyone, rate-limited, with history for signed-in users. A `searchProducts` tool reuses `server/queries` search, and the chat renders product cards that call the existing `addToCart` action.
- **Visual search:** a vision model describes the uploaded photo, the description is embedded with `text-embedding-3-small`, and matches come from a pgvector HNSW index in a `product_embeddings` table. OpenAI embeddings are text-only.
- **Admin description generator:** structured output.
- **Comparisons:** `/compare?ids=`, a side-by-side spec table built on the `specs` and `compatibleWith` fields, with an AI summary.
- **v1 already supports this:** structured product fields, a reusable search service and a reusable cart action. pgvector is a one-migration add-on.

## 10. Open risks
1. **Timeline vs scope:** a full v1 in one day is unrealistic. Mitigation: a live URL in Milestone 1, then continuous deploys in priority order. Milestones 5–6 may take an extra day or two.
2. **User setup tasks block integration:** Neon Auth, Stripe and ImageKit can't be wired up until the user's keys exist (Phase 0).
3. **Neon Auth unknowns:** whether Google OAuth needs the production domain added to trusted origins, whether its email sending covers verification and reset, and whether account deletion is supported. Check the docs at implementation time.
4. **Free-tier ceilings:**
   - Neon: 100 CU-hours a month, and cold starts after 5 minutes idle. Mitigated with caching.
   - ImageKit: 3 GB and 500 video units.
   - Vercel Hobby: 4 active-CPU hours a month, and no overage (the site pauses until the next cycle).
   - Fine for portfolio traffic; a traffic spike could pause the site.
5. **Free-account inactivity:** ImageKit's free-plan inactivity policy is unverified. Check this so the demo doesn't go dark within the year.
6. **Resend sandbox:** delivers only to the owner. Visitors see emails only through the in-app outbox.
7. **Stripe hosted page in E2E:** automating checkout.stripe.com is flaky. E2E stops at the redirect, and payment is simulated with signed webhook events.
8. **No GitHub CLI:** pushing uses git over HTTPS with Git Credential Manager (a browser login). The Vercel import is a one-time click in the dashboard.

## 11. Verification
- **Local:** `npm run dev`, plus `stripe listen --forward-to localhost:3000/api/webhooks/stripe`. Walk through the whole flow:
  1. Browse, filter and search, including a typo.
  2. Open a product page, switch variants, play the video.
  3. Add to cart as a guest, then sign in and confirm the cart merges.
  4. Check out with card 4242 4242 4242 4242.
  5. Confirm the order is paid, stock decremented, the email logged and delivered to the owner's inbox, and the order shows in the account.
  6. As admin, move the order to shipped with tracking; the timeline and email update.
  7. Issue a partial refund; it shows in Stripe and on the order.
  8. Let a checkout session expire (`stripe trigger checkout.session.expired`); the stock is released.
  9. Upload images and a video in admin; they appear on the product page.
- **Automated:** `npm run lint`, `npm run typecheck`, `npm test` (Vitest) and `npx playwright test`, all green in GitHub Actions.
- **Production:** smoke-test the same flow on the Vercel URL with the production webhook endpoint. Lighthouse (mobile) ≥ 90 for performance, accessibility and SEO on home and the product page. Sentry receives a test error.
