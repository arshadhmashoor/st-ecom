/**
 * Landing page imagery and editorial content (banners, moments, gallery). Products live in
 * ./products.ts. Photos are from Unsplash (free license); credits are in public/images/home/CREDITS.md.
 */
import type { DepartmentSlug } from "@/config/categories"

const img = (name: string) => `/images/home/${name}.webp`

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
