import type { Metadata } from "next"

import { SettingsForms } from "@/components/account/settings-forms"
import { requireUser } from "@/lib/auth/session"
import { getSignInMethods } from "@/server/queries/accounts"
import { getCustomerProfile } from "@/server/queries/customer"

export const metadata: Metadata = { title: "Settings", robots: { index: false } }

export default async function SettingsPage() {
  const user = await requireUser("/account/settings")
  const [methods, profile] = await Promise.all([getSignInMethods(user.id), getCustomerProfile(user.id)])
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl">Settings</h1>
        <p className="text-muted-foreground">Manage your profile, password, address and emails.</p>
      </header>
      <SettingsForms
        user={{ name: user.name, email: user.email }}
        isAdmin={user.role === "admin"}
        // If the database can't be reached, keep the password form; a wrong guess only shows an error.
        hasPassword={methods === null || methods.includes("email")}
        address={profile.address}
        emailPreferences={profile.emailPreferences}
      />
    </div>
  )
}
