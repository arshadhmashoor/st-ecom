# Ceylon Royal Mobile: a full-stack e-commerce store for phones & mobile accessories

> **Live demo:** [ceylon-royal-mobile.vercel.app](https://ceylon-royal-mobile.vercel.app) · A Sri Lankan store: prices are in **rupees (LKR)** and delivery is island-wide. Payments run on **Stripe Checkout in test mode**: pay with the test card `4242 4242 4242 4242` (any future expiry date, any CVC). Nothing is charged.

Ceylon Royal Mobile is a premium, responsive online store for smartphones and mobile accessories (chargers, cables, earbuds, headphones, speakers, cases, tempered glass and more), built as a full-stack portfolio project. It covers the whole commerce loop on a real database: catalog, search and filters, product variants, cart, checkout with stock control, order tracking, verified reviews and a private admin dashboard with inventory and sales analytics.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 16** (App Router, React Server Components, Server Actions, Cache Components) + **TypeScript** |
| UI | **Tailwind CSS v4** + **shadcn/ui** (Radix), royal black-and-gold design system |
| Database | **Neon Postgres** + **Drizzle ORM**: migrations, transactions, SQL analytics; cached catalog with typo-tolerant search |
| Auth | **Neon Auth** (managed Better Auth) — email/password + Google |
| Media | **ImageKit** — image/video uploads, CDN, on-the-fly transforms |
| Payments | **Stripe Checkout** (test mode) charging in Sri Lankan rupees: hosted payment page, signed webhooks, card refunds from the admin |
| Email | **Resend** (sandbox: delivered to the store owner's inbox) + in-app email outbox |
| Quality | Vitest, Playwright, GitHub Actions CI, Sentry, Vercel Analytics |

## Features (roadmap)

- [x] Design system (royal black & gold), responsive layout, 8-department category tree
- [x] Built for Sri Lanka: prices in rupees (LKR), island-wide delivery rates, addresses with the 25 districts and 5-digit postal codes, local couriers for tracking
- [x] Landing page: lifestyle hero, department tiles, best sellers and new arrivals, editorial banners, newsletter
- [x] Catalog on Neon + Drizzle: shop and category pages with filters, sorting and pagination, search with typo correction
- [x] Product pages: image gallery with zoom, colour and model/storage variants, live stock, spec sheets and verified-purchase reviews
- [x] Neon Auth sign-in: email/password and Google, password reset, protected account and admin areas (admins via `ADMIN_EMAILS`)
- [x] Checkout: server-side re-pricing, stock taken in one transaction (no overselling), guest or account orders, saved addresses
- [x] Account: order history with a status timeline and tracking, wishlist, saved address and email preferences; guest order lookup
- [x] Admin: sales dashboard, products with variants and ImageKit uploads, inventory with an adjustment log, order fulfilment and refunds, review moderation, customers, email outbox, and a tax switch with a configurable rate (off by default)
- [x] Order emails through Resend: confirmation, shipping, delivery and refund emails; the sandbox delivers to the owner's inbox and every email is kept in the outbox (test button in Admin › Settings)
- [x] Stripe Checkout (test mode): stock is held while the shopper pays; signed webhooks and the return link both settle the order safely (idempotent); abandoned payment pages expire and restock; full and partial card refunds from the admin. Without Stripe keys, checkout falls back to a simulated payment
- [ ] Carts saved to the account and merged on sign-in
- [ ] Tests (Vitest, Playwright) and CI
- [ ] **v2:** AI shopping assistant, visual search, AI descriptions and comparisons

## Local development

```bash
npm install
cp .env.example .env.local   # fill in your keys
npm run db:migrate           # create the tables
npm run db:seed              # sample catalog, 90 days of orders and reviews
npm run dev
```

See `.env.example` for every variable and where to find it.

Stripe can't reach `localhost`, so locally the order is settled when Stripe sends the shopper back to the store. In production a webhook endpoint (`/api/webhooks/stripe`, events `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `checkout.session.expired`) also settles orders whose shopper closed the tab before returning.

## Credits

Photos are from [Unsplash](https://unsplash.com) under the Unsplash License. Photographers are credited in [`public/images/home/CREDITS.md`](public/images/home/CREDITS.md) (landing page) and [`public/images/products/CREDITS.md`](public/images/products/CREDITS.md) (products). Product names and brands are fictional. The Ceylon Royal Mobile logo belongs to the store owner.
