import type { Metadata } from "next"
import { Suspense } from "react"

import { CartView } from "@/components/cart/cart-view"
import { ProductRow } from "@/components/home/product-row"
import { PageHeader } from "@/components/store/page-header"
import { getBestSellers } from "@/server/queries/catalog"
import { getCurrentUser } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Your cart", robots: { index: false } }

export default async function CartPage() {
  const recommended = await getBestSellers(4)
  return (
    <>
      <PageHeader crumbs={[{ label: "Home", href: "/" }, { label: "Cart" }]} title="Your cart" />
      <div className="container-page">
        <Suspense fallback={<CartView />}>
          <SignedInCart />
        </Suspense>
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

/** The cart is the same for everyone; a signed-in shopper's email goes on the order. */
async function SignedInCart() {
  const user = await getCurrentUser()
  return <CartView email={user?.email} />
}
