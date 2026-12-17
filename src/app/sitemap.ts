import type { MetadataRoute } from "next"

import { siteConfig } from "@/config/site"
import { allCategorySlugs } from "@/lib/categories"
import { getProductSlugs } from "@/server/queries/catalog"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProductSlugs()
  return [
    { url: siteConfig.url, changeFrequency: "daily", priority: 1 },
    { url: `${siteConfig.url}/shop`, changeFrequency: "daily", priority: 0.9 },
    ...allCategorySlugs.map((slug) => ({
      url: `${siteConfig.url}/category/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((slug) => ({
      url: `${siteConfig.url}/products/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    { url: `${siteConfig.url}/orders/lookup`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteConfig.url}/legal/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${siteConfig.url}/legal/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ]
}
