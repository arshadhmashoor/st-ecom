import { Departments } from "@/components/home/departments"
import { FeatureBanners } from "@/components/home/feature-banners"
import { Gallery } from "@/components/home/gallery"
import { Hero } from "@/components/home/hero"
import { Moments } from "@/components/home/moments"
import { Newsletter } from "@/components/home/newsletter"
import { Perks } from "@/components/home/perks"
import { ProductRow } from "@/components/home/product-row"
import { SetupBanner } from "@/components/home/setup-banner"
import { Story } from "@/components/home/story"
import { getBestSellers, getNewArrivals } from "@/server/queries/catalog"

// Landing page. Section order follows the home page reference (design/ui_design_ref.png).
// Data is hard-coded in src/lib/mock until the catalog moves to Neon (PLAN.md, Milestone 2).
export default async function HomePage() {
  const [bestSellers, newArrivals] = await Promise.all([getBestSellers(4), getNewArrivals(4)])
  return (
    <>
      <Hero />
      <Perks />
      <Departments />
      <FeatureBanners />
      <ProductRow
        eyebrow="Best sellers"
        title="Our most loved picks"
        href="/shop"
        products={bestSellers}
      />
      <Story />
      <Moments />
      <ProductRow
        eyebrow="Just landed"
        title="New arrivals"
        href="/shop?sort=newest"
        products={newArrivals}
      />
      <SetupBanner />
      <Gallery />
      <Newsletter />
    </>
  )
}
