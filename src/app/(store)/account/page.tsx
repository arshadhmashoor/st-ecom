import { ArrowRightIcon, HeartIcon, MapPinIcon, PackageIcon, StarIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { NoOrders } from "@/components/account/no-orders"
import { OrderCard } from "@/components/account/order-card"
import { WishlistCount } from "@/components/account/wishlist-count"
import { AddressBlock, OrderTimeline } from "@/components/orders/order-parts"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { formatDate } from "@/lib/format"
import { formatPrice } from "@/lib/money"
import { PAID_STATUSES } from "@/lib/orders"
import { getCustomerProfile, getWishlistIds } from "@/server/queries/customer"
import { getAccountOrders } from "@/server/queries/orders"

export const metadata: Metadata = { title: "My account", robots: { index: false } }

export default async function AccountPage() {
  const user = await requireUser()
  const [orders, profile, wishlist] = await Promise.all([
    getAccountOrders(user.id),
    getCustomerProfile(user.id),
    getWishlistIds(user.id),
  ])
  const active = orders.find((o) => ["paid", "processing", "shipped"].includes(o.status))
  const spent = orders.filter((o) => PAID_STATUSES.includes(o.status)).reduce((s, o) => s + o.totalCents - o.refundedCents, 0)

  const stats = [
    { label: "Orders", value: orders.length, icon: PackageIcon, href: "/account/orders" },
    { label: "Saved items", value: <WishlistCount initial={wishlist.length} />, icon: HeartIcon, href: "/account/wishlist" },
    { label: "Total spent", value: formatPrice(spent), icon: StarIcon, href: "/account/orders" },
  ]

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-xs font-medium tracking-[0.25em] text-brand uppercase">My account</p>
        <h1 className="text-4xl sm:text-5xl">Hello, {user.name.split(" ")[0]}</h1>
        <p className="text-muted-foreground">Member since {formatDate(user.createdAt)}</p>
      </header>

      <ul className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <li key={label}>
            <Link href={href} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-foreground/25">
              <span className="flex size-11 items-center justify-center rounded-full bg-secondary">
                <Icon className="size-4.5 text-brand" />
              </span>
              <span>
                <span className="block font-heading text-2xl">{value}</span>
                <span className="block text-xs text-muted-foreground">{label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {active && (
        <section className="space-y-5 rounded-3xl bg-secondary/70 p-6 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-brand uppercase">On its way</p>
              <h2 className="mt-1 text-2xl">Order {active.orderNumber}</h2>
            </div>
            <Button variant="outline" asChild className="bg-card">
              <Link href={`/account/orders/${active.orderNumber}`}>
                Track order <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
          </div>
          <OrderTimeline order={active} showLog={false} />
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl">Recent orders</h2>
          <Link href="/account/orders" className="text-sm font-medium hover:text-brand">
            View all
          </Link>
        </div>
        {orders.length ? (
          <div className="space-y-3">
            {orders.slice(0, 3).map((o) => (
              <OrderCard key={o.id} order={o} href={`/account/orders/${o.orderNumber}`} />
            ))}
          </div>
        ) : (
          <NoOrders />
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 flex items-center gap-2 font-sans text-sm font-semibold tracking-[0.18em] uppercase">
            <MapPinIcon className="size-4 text-brand" /> Default address
          </h2>
          {profile.address ? (
            <AddressBlock address={profile.address} />
          ) : (
            <p className="text-sm text-muted-foreground">
              No address saved yet.{" "}
              <Link href="/account/settings" className="font-medium text-foreground underline-offset-4 hover:underline">
                Add one in settings
              </Link>{" "}
              to speed up checkout.
            </p>
          )}
        </div>
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5">
          <div>
            <h2 className="font-sans text-sm font-semibold tracking-[0.18em] uppercase">Need help?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Returns are free within 30 days. Start one from any delivered order, or email us and we&apos;ll sort it out.
            </p>
          </div>
          <Button variant="outline" asChild className="w-fit">
            <Link href="/legal/terms#shipping">Shipping & returns</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
