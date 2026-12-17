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

- [x] Design system (royal black & gold), responsive layout, 8-department category tree
- [x] Landing page: lifestyle hero, department tiles, best sellers and new arrivals, editorial banners, newsletter (sample data for now)
- [ ] Product catalog with search, filters, sorting and pagination
- [ ] Product pages with image galleries, video showcases and color and model/storage variants, plus spec sheets
- [ ] Guest + account carts (merged on sign-in) and wishlist
- [ ] Stripe Checkout with stock reservation, tax and shipping options
- [ ] Order history with status timeline and tracking numbers
- [ ] Admin dashboard: products, media uploads, inventory, orders, refunds, reviews, analytics
- [ ] Verified-purchase reviews
- [ ] Transactional emails with an in-app outbox
- [ ] **v2:** AI shopping assistant, visual search, AI descriptions and comparisons

## Local development

```bash
npm install
cp .env.example .env.local   # fill in your keys
npm run dev
```

See `.env.example` for every variable and where to find it.

## Credits

Landing page photos are from [Unsplash](https://unsplash.com) under the Unsplash License. Photographers are credited in [`public/images/home/CREDITS.md`](public/images/home/CREDITS.md). The Ceylon Royal Mobile logo belongs to the store owner.
