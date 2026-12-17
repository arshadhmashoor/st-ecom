import { ProductCard } from "@/components/store/product-card"
import { SectionHeading } from "@/components/store/section-heading"
import type { MockProduct } from "@/lib/mock/catalog"

export function ProductRow({
  eyebrow,
  title,
  href,
  products,
}: {
  eyebrow: string
  title: string
  href: string
  products: MockProduct[]
}) {
  return (
    <section className="container-page py-16 sm:py-20">
      <SectionHeading eyebrow={eyebrow} title={title} href={href} />
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}
