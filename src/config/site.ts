export const siteConfig = {
  name: "ST-ecom",
  tagline: "Considered goods for everyday living",
  description:
    "ST-ecom is a modern, premium online store for thoughtfully designed home goods, beauty, tech accessories and gifts.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  currency: "USD",
  locale: "en-US",
  demo: {
    enabled: true,
    testCard: "4242 4242 4242 4242",
    message: "Portfolio demo store — no real orders are fulfilled.",
  },
  nav: [
    { title: "Shop all", href: "/shop" },
    { title: "Home & Living", href: "/category/home-living" },
    { title: "Beauty", href: "/category/beauty" },
    { title: "Tech", href: "/category/tech-accessories" },
    { title: "Accessories", href: "/category/accessories" },
    { title: "Gifts", href: "/category/gifts" },
  ],
  footer: {
    shop: [
      { title: "New arrivals", href: "/shop?sort=newest" },
      { title: "Best sellers", href: "/shop?sort=rating" },
      { title: "Gift ideas", href: "/category/gifts" },
    ],
    help: [
      { title: "Track an order", href: "/orders/lookup" },
      { title: "Shipping & returns", href: "/legal/terms#shipping" },
      { title: "Contact", href: "mailto:hello@example.com" },
    ],
    legal: [
      { title: "Privacy", href: "/legal/privacy" },
      { title: "Terms", href: "/legal/terms" },
    ],
  },
  shipping: {
    freeThresholdCents: 10_000,
    options: [
      { id: "standard", label: "Standard", amountCents: 599, minDays: 3, maxDays: 6 },
      { id: "express", label: "Express", amountCents: 1499, minDays: 1, maxDays: 2 },
    ],
  },
  links: {
    github: "https://github.com/",
  },
} as const

export type SiteConfig = typeof siteConfig
