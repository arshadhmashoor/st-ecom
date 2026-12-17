import { categoryTree } from "@/config/categories"

export const siteConfig = {
  name: "Ceylon Royal Mobile",
  tagline: "Premium phones & mobile accessories",
  description:
    "Ceylon Royal Mobile is a premium online store for smartphones and mobile accessories: chargers, cables, earbuds, headphones, speakers, cases, tempered glass and more.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  currency: "USD",
  locale: "en-US",
  /** `title` is used in the mobile menu, `shortTitle` in the desktop nav bar. */
  nav: [
    { title: "Shop all", shortTitle: "Shop all", href: "/shop" },
    ...categoryTree.map((c) => ({
      title: c.name,
      shortTitle: c.navLabel,
      href: `/category/${c.slug}`,
    })),
  ],
  footer: {
    shop: [
      { title: "Shop all", href: "/shop" },
      { title: "New arrivals", href: "/shop?sort=newest" },
      { title: "Best sellers", href: "/shop?sort=rating" },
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
