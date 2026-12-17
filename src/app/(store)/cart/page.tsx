import type { Metadata } from "next"

import { CartView } from "@/components/cart/cart-view"
import { ProductRow } from "@/components/home/product-row"
import { PageHeader } from "@/components/store/page-header"
import { getBestSellers } from "@/server/queries/catalog"
import { getTaxSettings } from "@/server/queries/settings"

export const metadata: Metadata = { title: "Your cart", robots: { index: false } }

export default async function CartPage() {
  const [recommended, tax] = await Promise.all([getBestSellers(4), getTaxSettings()])
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: "/" }, { label: "Cart" }]} title="Your cart" />
      <div className="container-page">
        <CartView tax={tax} />
      </div>
      <ProductRow
        eyebrow="Complete the setup"
        title="Customers also bought"
        products={recommended}
        className="container-page mt-16 border-t border-border pt-16 pb-24"
      />
    </>
  )
}
