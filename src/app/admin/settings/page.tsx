import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { EmailSettings } from "@/components/admin/email-settings"
import { TaxSettingsForm } from "@/components/admin/tax-settings-form"
import { getAdminSettings } from "@/server/queries/settings"
import { emailDelivery } from "@/server/services/emails"

export const metadata: Metadata = { title: "Settings" }

export default function AdminSettingsPage() {
  return (
    <>
      <AdminPageHeader title="Settings" description="Store-wide options. Changes apply to new checkouts right away." />
      <Suspense fallback={<div className="h-[34rem] animate-pulse rounded-2xl bg-secondary" />}>
        <Settings />
      </Suspense>
    </>
  )
}

async function Settings() {
  // getAdminSettings checks the visitor is an admin before anything below is shown.
  const settings = await getAdminSettings()
  return (
    <div className="space-y-6">
      <TaxSettingsForm initial={settings} />
      <EmailSettings recipient={emailDelivery()?.owner ?? null} />
    </div>
  )
}
