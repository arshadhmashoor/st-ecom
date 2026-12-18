import { RotateCcwIcon, ShieldCheckIcon, TruckIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ProductRow } from "@/components/home/product-row"
import { ProductGallery } from "@/components/product/product-gallery"
import { PurchasePanel } from "@/components/product/purchase-panel"
import { ReviewsSection } from "@/components/product/reviews-section"
import { Breadcrumbs } from "@/components/store/page-header"
import { Rating } from "@/components/store/rating"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { siteConfig } from "@/config/site"
import { freeShippingFrom, shippingSummary } from "@/lib/shipping-copy"
import { findCategory } from "@/lib/categories"
import { minPrice, totalStock, variantPrice } from "@/lib/product"
import { getProductBySlug, getProductReviews, getProductSlugs, getRelatedProducts } from "@/server/queries/catalog"

export async function generateStaticParams() {
  return (await getProductSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug)
  if (!product) return {}
  return {
    title: product.name,
    description: product.shortDescription,
    openGraph: { title: product.name, description: product.shortDescription, images: [product.media[0].url] },
  }
}

const perks = [
  {
    icon: TruckIcon,
    title: `Free delivery from ${freeShippingFrom}`,
    body: `Island-wide, in ${siteConfig.shipping.options[0].minDays}–${siteConfig.shipping.options[0].maxDays} business days.`,
  },
  { icon: RotateCcwIcon, title: "30-day returns", body: "Changed your mind? Send it back for free." },
  { icon: ShieldCheckIcon, title: "1-year warranty", body: "Every product is quality checked before it ships." },
]

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  // The slug is URL data: reading it inside Suspense lets every product link share one prefetched shell.
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails params={params} />
    </Suspense>
  )
}

function ProductSkeleton() {
  return (
    <div className="container-page pt-8 pb-24 sm:pt-10" aria-busy="true" aria-label="Loading product">
      <div className="h-4 w-64 animate-pulse rounded bg-secondary" />
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14 xl:gap-20">
        <div className="aspect-square animate-pulse rounded-3xl bg-secondary" />
        <div className="space-y-4">
          <div className="h-3 w-24 animate-pulse rounded bg-secondary" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-secondary" />
          <div className="h-4 w-40 animate-pulse rounded bg-secondary" />
          <div className="h-20 animate-pulse rounded-xl bg-secondary" />
          <div className="h-12 animate-pulse rounded-xl bg-secondary" />
        </div>
      </div>
    </div>
  )
}

async function ProductDetails({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) notFound()

  const [reviews, related] = await Promise.all([getProductReviews(product.id), getRelatedProducts(product, 4)])
  const match = findCategory(product.categorySlug)!
  const prices = product.variants.map((v) => variantPrice(product, v))

  // Structured data for rich results (price, stock and rating in search).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    brand: { "@type": "Brand", name: product.brand },
    sku: product.variants[0].sku,
    image: product.media.map((m) => `${siteConfig.url}${m.url}`),
    aggregateRating: { "@type": "AggregateRating", ratingValue: product.ratingAvg, reviewCount: product.ratingCount },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: siteConfig.currency,
      lowPrice: (minPrice(product) / 100).toFixed(2),
      highPrice: (Math.max(...prices) / 100).toFixed(2),
      offerCount: product.variants.length,
      availability: totalStock(product) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <div className="container-page pt-8 sm:pt-10">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: match.department.name, href: `/category/${match.department.slug}` },
            { label: match.sub?.name ?? "", href: `/category/${product.categorySlug}` },
            { label: product.name },
          ]}
        />

        {/* items-start: a stretched gallery would size its square image from the tall details column. */}
        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-14 xl:gap-20">
          <ProductGallery media={product.media} name={product.name} />

          <div className="space-y-7">
            <div className="space-y-3">
              <p className="text-xs font-medium tracking-[0.2em] text-brand uppercase">{product.brand}</p>
              <h1 className="text-3xl leading-tight text-balance sm:text-4xl">{product.name}</h1>
              <Link href="#reviews" className="inline-flex hover:text-brand">
                <Rating value={product.ratingAvg} count={product.ratingCount} className="text-sm" />
              </Link>
              <p className="text-muted-foreground">{product.shortDescription}</p>
            </div>

            <PurchasePanel product={product} />

            <ul className="grid gap-4 rounded-2xl bg-secondary/70 p-5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {perks.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-3 xl:flex-col xl:gap-2">
                  <Icon className="size-5 shrink-0 text-brand" strokeWidth={1.6} />
                  <div>
                    <p className="text-sm font-medium">{title}</p>
                    <p className="text-xs text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <Accordion type="multiple" defaultValue={["details"]} className="border-t border-border">
              <AccordionItem value="details">
                <AccordionTrigger>Details</AccordionTrigger>
                <AccordionContent className="leading-relaxed text-muted-foreground">{product.description}</AccordionContent>
              </AccordionItem>
              <AccordionItem value="specs">
                <AccordionTrigger>Specifications</AccordionTrigger>
                <AccordionContent>
                  <dl className="divide-y divide-border text-sm">
                    {product.specs.map((s) => (
                      <div key={s.label} className="grid grid-cols-[9rem_1fr] gap-4 py-2.5">
                        <dt className="text-muted-foreground">{s.label}</dt>
                        <dd>{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </AccordionContent>
              </AccordionItem>
              {product.compatibleWith.length > 0 && (
                <AccordionItem value="compat">
                  <AccordionTrigger>Works with</AccordionTrigger>
                  <AccordionContent>
                    <ul className="flex flex-wrap gap-2">
                      {product.compatibleWith.map((d) => (
                        <li key={d} className="rounded-full bg-secondary px-3 py-1 text-xs">
                          {d}
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              )}
              <AccordionItem value="shipping">
                <AccordionTrigger>Shipping & returns</AccordionTrigger>
                <AccordionContent className="space-y-2 text-muted-foreground">
                  <p>{shippingSummary}</p>
                  <p>
                    Return anything within 30 days for a full refund. <Link href="/legal/terms#shipping" className="underline underline-offset-4 hover:text-brand">Read the full policy</Link>.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </div>

      <ReviewsSection product={product} reviews={reviews} />

      <ProductRow
        eyebrow="You may also like"
        title="Pairs well with"
        href={`/category/${product.department}`}
        products={related}
        className="container-page border-t border-border pt-16 pb-24 sm:pt-20"
      />
    </>
  )
}
