import type { Metadata } from "next"

import { SettingsForms } from "@/components/account/settings-forms"
import { demoAddress } from "@/lib/mock/customers"
import { requireUser } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Settings", robots: { index: false } }

export default async function SettingsPage() {
  const user = await requireUser("/account/settings")
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl">Settings</h1>
        <p className="text-muted-foreground">Manage your profile, password, address and emails.</p>
      </header>
      <SettingsForms user={{ name: user.name, email: user.email }} address={demoAddress} />
    </div>
  )
}
