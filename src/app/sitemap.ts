import type { MetadataRoute } from "next"

import { siteConfig } from "@/config/site"

// Static routes for now; product and category URLs are added once the catalog exists.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteConfig.url, changeFrequency: "daily", priority: 1 },
    { url: `${siteConfig.url}/shop`, changeFrequency: "daily", priority: 0.9 },
  ]
}
