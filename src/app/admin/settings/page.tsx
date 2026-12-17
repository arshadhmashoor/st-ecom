import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { TaxSettingsForm } from "@/components/admin/tax-settings-form"
import { getAdminSettings } from "@/server/queries/settings"

export const metadata: Metadata = { title: "Settings" }

export default function AdminSettingsPage() {
  return (
    <>
      <AdminPageHeader title="Settings" description="Store-wide options. Changes apply to new checkouts right away." />
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-secondary" />}>
        <Settings />
      </Suspense>
    </>
  )
}

async function Settings() {
  const settings = await getAdminSettings()
  return <TaxSettingsForm initial={settings} />
}
