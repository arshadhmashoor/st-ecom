/**
 * The store's department tree: 8 departments, each with subcategories.
 * Single source of truth for navigation now, and for the database seed in Milestone 2.
 * Every slug is unique across the whole tree (categories are one table with a `parentId`).
 */
export type CategoryNode = {
  slug: string
  name: string
  /** Short label for the desktop nav bar and the home page department row. */
  navLabel: string
  description: string
  children: readonly { slug: string; name: string }[]
}

export const categoryTree = [
  {
    slug: "phones-tablets",
    name: "Phones & Tablets",
    navLabel: "Phones",
    description: "Smartphones, tablets, everyday feature phones and stylus pens.",
    children: [
      { slug: "smartphones", name: "Smartphones" },
      { slug: "tablets", name: "Tablets" },
      { slug: "feature-phones", name: "Feature Phones" },
      { slug: "stylus-pens", name: "Stylus Pens" },
    ],
  },
  {
    slug: "audio",
    name: "Audio",
    navLabel: "Audio",
    description: "AirPods-style earbuds, headphones, headsets, speakers, subwoofers and mics.",
    children: [
      { slug: "wireless-earbuds", name: "Wireless Earbuds" },
      { slug: "headphones", name: "Headphones" },
      { slug: "headsets", name: "Headsets" },
      { slug: "earphones", name: "Wired Earphones" },
      { slug: "speakers", name: "Bluetooth Speakers" },
      { slug: "subwoofers", name: "Woofers & Subwoofers" },
      { slug: "microphones", name: "Microphones" },
    ],
  },
  {
    slug: "charging-power",
    name: "Charging & Power",
    navLabel: "Charging",
    description: "Fast chargers, wireless pads, car chargers, cables and power banks.",
    children: [
      { slug: "chargers", name: "Wall Chargers" },
      { slug: "wireless-chargers", name: "Wireless Chargers" },
      { slug: "car-chargers", name: "Car Chargers" },
      { slug: "cables", name: "Cables & Adapters" },
      { slug: "power-banks", name: "Power Banks" },
    ],
  },
  {
    slug: "cases-protection",
    name: "Cases & Protection",
    navLabel: "Protection",
    description: "Phone covers, tempered glass, lens protectors, tech pouches and cleaning kits.",
    children: [
      { slug: "phone-cases", name: "Phone Cases & Covers" },
      { slug: "tempered-glass", name: "Tempered Glass" },
      { slug: "lens-protectors", name: "Camera Lens Protectors" },
      { slug: "tablet-cases", name: "Tablet Cases" },
      { slug: "tech-pouches", name: "Tech Pouches" },
      { slug: "cleaning-kits", name: "Cleaning & Care" },
    ],
  },
  {
    slug: "computer-gaming",
    name: "Computer & Gaming",
    navLabel: "PC & Gaming",
    description: "Keyboards, mice, webcams, USB hubs and mobile gaming gear.",
    children: [
      { slug: "keyboards", name: "Keyboards" },
      { slug: "mice", name: "Mice & Mouse Pads" },
      { slug: "webcams", name: "Webcams" },
      { slug: "usb-hubs", name: "USB Hubs & Docks" },
      { slug: "mobile-gaming", name: "Mobile Gaming" },
    ],
  },
  {
    slug: "wearables",
    name: "Wearables",
    navLabel: "Wearables",
    description: "Smartwatches, fitness bands, straps and smart trackers.",
    children: [
      { slug: "smartwatches", name: "Smartwatches" },
      { slug: "fitness-bands", name: "Fitness Bands" },
      { slug: "watch-straps", name: "Watch Straps & Chargers" },
      { slug: "smart-trackers", name: "Smart Trackers" },
    ],
  },
  {
    slug: "storage",
    name: "Storage",
    navLabel: "Storage",
    description: "Memory cards, flash drives, portable SSDs and card readers.",
    children: [
      { slug: "memory-cards", name: "Memory Cards" },
      { slug: "flash-drives", name: "USB Flash Drives" },
      { slug: "portable-ssds", name: "Portable SSDs" },
      { slug: "card-readers", name: "Card Readers & OTG" },
    ],
  },
  {
    slug: "mounts-creator",
    name: "Mounts & Creator Gear",
    navLabel: "Creator Gear",
    description: "Car mounts, stands, tripods, gimbals, ring lights and grips.",
    children: [
      { slug: "car-mounts", name: "Car Mounts" },
      { slug: "stands", name: "Stands & Holders" },
      { slug: "tripods", name: "Tripods & Selfie Sticks" },
      { slug: "gimbals", name: "Gimbals" },
      { slug: "ring-lights", name: "Ring Lights" },
      { slug: "phone-grips", name: "Phone Grips" },
    ],
  },
] as const satisfies readonly CategoryNode[]

export type DepartmentSlug = (typeof categoryTree)[number]["slug"]
