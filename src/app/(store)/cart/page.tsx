import type { Metadata } from "next"

import { CartView } from "@/components/cart/cart-view"
import { ProductRow } from "@/components/home/product-row"
import { PageHeader } from "@/components/store/page-header"
import { getBestSellers } from "@/server/queries/catalog"
import { getCurrentUser } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Your cart", robots: { index: false } }

export default async function CartPage() {
  const [recommended, user] = await Promise.all([getBestSellers(4), getCurrentUser()])
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: "/" }, { label: "Cart" }]} title="Your cart" />
      <div className="container-page">
        <CartView email={user.email} />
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
