/**
 * Hard-coded demo data for the landing page. It is replaced by the Neon database in Milestone 2;
 * the shapes mirror the planned schema (PLAN.md §2) so components won't need to change much.
 * All brands and products are fictional. Photos are from Unsplash (free license); credits are in
 * public/images/home/CREDITS.md.
 */
import type { DepartmentSlug } from "@/config/categories"

const img = (name: string) => `/images/home/${name}.webp`

export type MockProduct = {
  id: string
  slug: string
  name: string
  brand: string
  department: DepartmentSlug
  priceCents: number
  compareAtPriceCents?: number
  rating: number
  reviewCount: number
  image: string
  badge?: "Best seller" | "New"
  colors: { name: string; hex: string }[]
}

export const heroImage = img("hero")

export const departmentImages: Record<DepartmentSlug, string> = {
  "phones-tablets": img("dept-phones"),
  audio: img("dept-audio"),
  "charging-power": img("dept-charging"),
  "cases-protection": img("dept-cases"),
  "computer-gaming": img("dept-computer"),
  wearables: img("dept-wearables"),
  storage: img("dept-storage"),
  "mounts-creator": img("dept-creator"),
}

export const bestSellers: MockProduct[] = [
  {
    id: "p1",
    slug: "halo-15w-wireless-charging-pad",
    name: "Halo 15W Wireless Charging Pad",
    brand: "Royal & Oak",
    department: "charging-power",
    priceCents: 4900,
    compareAtPriceCents: 5900,
    rating: 4.8,
    reviewCount: 214,
    image: img("product-charging-dock"),
    badge: "Best seller",
    colors: [
      { name: "Pearl", hex: "#f4f2ee" },
      { name: "Graphite", hex: "#3a3a38" },
    ],
  },
  {
    id: "p2",
    slug: "aura-pro-wireless-earbuds",
    name: "Aura Pro Wireless Earbuds",
    brand: "Aurelia Audio",
    department: "audio",
    priceCents: 12900,
    rating: 4.7,
    reviewCount: 538,
    image: img("product-earbuds"),
    colors: [
      { name: "Pearl", hex: "#f4f2ee" },
      { name: "Midnight", hex: "#2a2b30" },
    ],
  },
  {
    id: "p3",
    slug: "halo-anc-over-ear-headphones",
    name: "Halo ANC Over-Ear Headphones",
    brand: "Aurelia Audio",
    department: "audio",
    priceCents: 19900,
    rating: 4.8,
    reviewCount: 341,
    image: img("product-headphones"),
    badge: "Best seller",
    colors: [
      { name: "Cream", hex: "#e8dccb" },
      { name: "Black", hex: "#2a2a2a" },
    ],
  },
  {
    id: "p4",
    slug: "wool-felt-tablet-sleeve",
    name: "Wool Felt & Leather Tablet Sleeve",
    brand: "Kandy Leather Co.",
    department: "cases-protection",
    priceCents: 4500,
    rating: 4.6,
    reviewCount: 127,
    image: img("product-tablet-sleeve"),
    colors: [
      { name: "Stone felt", hex: "#8d8a86" },
      { name: "Tan leather", hex: "#a86b3f" },
    ],
  },
]

export const newArrivals: MockProduct[] = [
  {
    id: "p5",
    slug: "oak-block-headphone-stand",
    name: "Oak Block Headphone Stand",
    brand: "Royal & Oak",
    department: "mounts-creator",
    priceCents: 3900,
    rating: 4.9,
    reviewCount: 66,
    image: img("product-headphone-stand"),
    badge: "New",
    colors: [
      { name: "Oak", hex: "#c9a27a" },
      { name: "Walnut", hex: "#5b3b26" },
    ],
  },
  {
    id: "p6",
    slug: "soft-touch-silicone-phone-case",
    name: "Soft-Touch Silicone Phone Case",
    brand: "Ceylon Royal",
    department: "cases-protection",
    priceCents: 2900,
    rating: 4.7,
    reviewCount: 289,
    image: img("product-phone-case"),
    badge: "New",
    colors: [
      { name: "Blush", hex: "#ecd3d0" },
      { name: "Mint", hex: "#a8d8d0" },
      { name: "Rose", hex: "#e98fa0" },
      { name: "Slate", hex: "#4a4f57" },
    ],
  },
  {
    id: "p7",
    slug: "trio-10000-mah-power-bank",
    name: "Trio 10,000 mAh Power Bank",
    brand: "Voltaire",
    department: "charging-power",
    priceCents: 4900,
    compareAtPriceCents: 5900,
    rating: 4.6,
    reviewCount: 198,
    image: img("product-power-bank"),
    colors: [
      { name: "White", hex: "#f6f6f4" },
      { name: "Graphite", hex: "#3a3a38" },
    ],
  },
  {
    id: "p8",
    slug: "orb-smart-speaker",
    name: "Orb 360° Smart Speaker",
    brand: "Monarch Audio",
    department: "audio",
    priceCents: 9900,
    rating: 4.5,
    reviewCount: 152,
    image: img("product-speaker"),
    badge: "New",
    colors: [
      { name: "Charcoal", hex: "#2e2e2c" },
      { name: "Chalk", hex: "#ecebe7" },
    ],
  },
]

export const featureBanners = [
  {
    eyebrow: "The work-from-home edit",
    title: "A desk fit for royalty",
    body: "Keyboards, stands and charging docks that keep your setup calm and clutter-free.",
    cta: "Shop desk setup",
    href: "/category/computer-gaming",
    image: img("banner-desk"),
  },
  {
    eyebrow: "Bedside essentials",
    title: "Charge quietly, sleep soundly",
    body: "Wireless pads and docks that power up your phone and earbuds overnight.",
    cta: "Shop charging",
    href: "/category/charging-power",
    image: img("banner-bedside"),
  },
] as const

export const storyImage = img("story")

export const moments = [
  {
    title: "On the couch",
    caption: "Soft-touch cases",
    href: "/category/cases-protection",
    image: img("moment-couch"),
  },
  {
    title: "By the bed",
    caption: "Charging stations",
    href: "/category/charging-power",
    image: img("moment-bedside"),
  },
  {
    title: "On the go",
    caption: "Bags, pouches & power",
    href: "/category/charging-power",
    image: img("moment-onthego"),
  },
] as const

export const setupBannerImage = img("banner-setup")

export const gallery = [
  { image: img("gallery-1"), alt: "An everyday-carry flat lay with a watch, keys and a notebook" },
  { image: img("gallery-2"), alt: "A phone in a clear case on a wooden table" },
  { image: img("gallery-3"), alt: "A potted plant beside a speaker" },
  { image: img("gallery-4"), alt: "A bright, minimal desk with a lamp and a phone" },
  { image: img("gallery-5"), alt: "A laptop, coffee and notes on a wooden desk" },
  { image: img("gallery-6"), alt: "Coffee, a keyboard and a pen on a white desk" },
] as const

export const newsletterImage = img("newsletter")
