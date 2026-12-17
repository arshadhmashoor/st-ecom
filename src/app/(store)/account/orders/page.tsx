import type { Metadata } from "next"

import { NoOrders } from "@/components/account/no-orders"
import { OrderCard } from "@/components/account/order-card"
import { requireUser } from "@/lib/auth/session"
import { getAccountOrders } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Orders", robots: { index: false } }

export default async function AccountOrdersPage() {
  const user = await requireUser("/account/orders")
  const orders = await getAccountOrders(user.id)
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl">Orders</h1>
        <p className="text-muted-foreground">Track deliveries, see receipts and start a return.</p>
      </header>
      {orders.length ? (
        <div className="space-y-3">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} href={`/account/orders/${o.orderNumber}`} />
          ))}
        </div>
      ) : (
        <NoOrders />
      )}
    </div>
  )
}
