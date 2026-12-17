import type { Metadata } from "next"

import { LastOrderNotice } from "@/components/account/last-order-notice"
import { OrderCard } from "@/components/account/order-card"
import { getCurrentUser, getCustomerOrders } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Orders", robots: { index: false } }

export default async function AccountOrdersPage() {
  const user = await getCurrentUser()
  const orders = await getCustomerOrders(user.id)
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl">Orders</h1>
        <p className="text-muted-foreground">Track deliveries, see receipts and start a return.</p>
      </header>
      <LastOrderNotice />
      <div className="space-y-3">
        {orders.map((o) => (
          <OrderCard key={o.id} order={o} href={`/account/orders/${o.orderNumber}`} />
        ))}
      </div>
    </div>
  )
}
