# Ceylon Royal Mobile: a full-stack e-commerce store for phones & mobile accessories

> **Live demo:** [st-ecom-ver.vercel.app](https://st-ecom-ver.vercel.app) · Payments run in **test mode**: checkout records a simulated payment, so no card details are needed and nothing is charged.

Ceylon Royal Mobile is a premium, responsive online store for smartphones and mobile accessories (chargers, cables, earbuds, headphones, speakers, cases, tempered glass and more), built as a full-stack portfolio project. It covers the whole commerce loop on a real database: catalog, search and filters, product variants, cart, checkout with stock control, order tracking, verified reviews and a private admin dashboard with inventory and sales analytics.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 16** (App Router, React Server Components, Server Actions, Cache Components) + **TypeScript** |
| UI | **Tailwind CSS v4** + **shadcn/ui** (Radix), royal black-and-gold design system |
| Database | **Neon Postgres** + **Drizzle ORM**: migrations, transactions, SQL analytics; cached catalog with typo-tolerant search |
| Auth | **Neon Auth** (managed Better Auth) — email/password + Google |
| Media | **ImageKit** — image/video uploads, CDN, on-the-fly transforms |
| Payments | Simulated test payments today; **Stripe Checkout** (test mode) + webhooks next |
| Email | **Resend** (sandbox: delivered to the store owner's inbox) + in-app email outbox |
| Quality | Vitest, Playwright, GitHub Actions CI, Sentry, Vercel Analytics |

## Features (roadmap)

- [x] Design system (royal black & gold), responsive layout, 8-department category tree
- [x] Landing page: lifestyle hero, department tiles, best sellers and new arrivals, editorial banners, newsletter
- [x] Catalog on Neon + Drizzle: shop and category pages with filters, sorting and pagination, search with typo correction
- [x] Product pages: image gallery with zoom, colour and model/storage variants, live stock, spec sheets and verified-purchase reviews
- [x] Neon Auth sign-in: email/password and Google, password reset, protected account and admin areas (admins via `ADMIN_EMAILS`)
- [x] Checkout: server-side re-pricing, stock taken in one transaction (no overselling), guest or account orders, saved addresses
- [x] Account: order history with a status timeline and tracking, wishlist, saved address and email preferences; guest order lookup
- [x] Admin: sales dashboard, products with variants and ImageKit uploads, inventory with an adjustment log, order fulfilment and refunds, review moderation, customers, email outbox, and a tax switch with a configurable rate (off by default)
- [x] Order emails through Resend: confirmation, shipping, delivery and refund emails; the sandbox delivers to the owner's inbox and every email is kept in the outbox (test button in Admin › Settings)
- [ ] Stripe Checkout with webhooks (the checkout already reserves stock and re-prices on the server)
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

## Credits

Photos are from [Unsplash](https://unsplash.com) under the Unsplash License. Photographers are credited in [`public/images/home/CREDITS.md`](public/images/home/CREDITS.md) (landing page) and [`public/images/products/CREDITS.md`](public/images/products/CREDITS.md) (products). Product names and brands are fictional. The Ceylon Royal Mobile logo belongs to the store owner.
