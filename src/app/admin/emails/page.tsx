import { InfoIcon } from "lucide-react"
import type { Metadata } from "next"

import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { EmailOutbox } from "@/components/admin/email-outbox"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getEmailLog } from "@/server/queries/orders"

export const metadata: Metadata = { title: "Email outbox" }

export default async function AdminEmailsPage() {
  const emails = await getEmailLog()
  return (
    <>
      <AdminPageHeader title="Email outbox" description="Every email the store sends, with the exact content the customer got." />
      <Alert className="mb-6 rounded-2xl">
        <InfoIcon />
        <AlertTitle>Why most emails say “Logged”</AlertTitle>
        <AlertDescription>
          The store uses Resend&apos;s free sandbox, which only delivers to the owner&apos;s inbox. Emails to other
          addresses are recorded here instead, and customers see theirs on the order page.
        </AlertDescription>
      </Alert>
      <EmailOutbox emails={emails} />
    </>
  )
}
