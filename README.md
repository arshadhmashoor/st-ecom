# Ceylon Royal Mobile: a full-stack e-commerce store for phones & mobile accessories

> **Live demo:** [st-ecom-ver.vercel.app](https://st-ecom-ver.vercel.app) · Payments run in **Stripe test mode** (use card `4242 4242 4242 4242`).

Ceylon Royal Mobile is a premium, responsive online store for smartphones and mobile accessories (chargers, cables, earbuds, headphones, speakers, cases, tempered glass and more), built as a full-stack portfolio project. It covers the whole commerce loop: catalog, search and filters, product variants, cart, Stripe checkout, order tracking and a private admin dashboard with inventory and sales analytics.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 16** (App Router, React Server Components, Server Actions, Cache Components) + **TypeScript** |
| UI | **Tailwind CSS v4** + **shadcn/ui** (Radix), royal black-and-gold design system |
| Database | **Neon Postgres** + **Drizzle ORM** (full-text search with `tsvector` + `pg_trgm`) |
| Auth | **Neon Auth** (managed Better Auth) — email/password + Google |
| Media | **ImageKit** — image/video uploads, CDN, on-the-fly transforms |
| Payments | **Stripe Checkout** (test mode) + webhooks, Stripe Tax, refunds |
| Email | **Resend** (sandbox) + in-app email outbox |
| Quality | Vitest, Playwright, GitHub Actions CI, Sentry, Vercel Analytics |

## Features (roadmap)

Every page is built and clickable now, running on sample data. Next, each one is wired to Neon, Stripe, ImageKit and Resend.

- [x] Design system (royal black & gold), responsive layout, 8-department category tree
- [x] Landing page: lifestyle hero, department tiles, best sellers and new arrivals, editorial banners, newsletter
- [x] Catalog UI: shop and category pages with filters, sorting and pagination, plus search with typo correction
- [x] Product pages: image gallery with zoom, colour and model/storage variants, stock states, spec sheets and reviews
- [x] Cart drawer and cart page, wishlist, and a simulated checkout (the cart lives in the browser for now)
- [x] Account: order history with a status timeline and tracking, wishlist, settings; guest order lookup
- [x] Admin UI: sales dashboard, products with variants and drag-to-reorder media, categories, inventory, orders with status changes and refunds, reviews moderation, customers, email outbox
- [ ] Neon Postgres + Drizzle behind the same queries, with full-text search
- [x] Neon Auth sign-in: email/password and Google, password reset, protected account and admin areas (admins via `ADMIN_EMAILS`)
- [ ] Carts merged on sign-in
- [ ] Stripe Checkout with stock reservation, tax and shipping options, webhooks and refunds
- [ ] ImageKit media uploads
- [ ] Transactional emails through Resend, recorded in the outbox
- [ ] Tests (Vitest, Playwright) and CI
- [ ] **v2:** AI shopping assistant, visual search, AI descriptions and comparisons

## Local development

```bash
npm install
cp .env.example .env.local   # fill in your keys
npm run dev
```

See `.env.example` for every variable and where to find it.

## Credits

Photos are from [Unsplash](https://unsplash.com) under the Unsplash License. Photographers are credited in [`public/images/home/CREDITS.md`](public/images/home/CREDITS.md) (landing page) and [`public/images/products/CREDITS.md`](public/images/products/CREDITS.md) (products). Product names and brands are fictional. The Ceylon Royal Mobile logo belongs to the store owner.
