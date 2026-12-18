"use client"

import { CircleCheckIcon, CircleDashedIcon, SendIcon } from "lucide-react"
import Link from "next/link"
import { useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { sendTestEmail } from "@/server/actions/admin-settings"

/** Shows whether order emails are delivered through Resend, and sends a test to the owner's inbox. */
export function EmailSettings({ recipient }: { recipient: string | null }) {
  const [pending, start] = useTransition()

  function onTest() {
    start(async () => {
      try {
        const res = await sendTestEmail()
        if (res.ok) toast.success(`Test email sent to ${res.data.to}`, { description: "It usually arrives within a minute. Check spam if it doesn't." })
        else toast.error("Couldn't send the test email", { description: res.error })
      } catch {
        toast.error("Couldn't reach the server", { description: "Check your connection and try again." })
      }
    })
  }

  return (
    <section className="grid gap-6 rounded-2xl border border-border bg-card p-6 md:grid-cols-[16rem_1fr] md:gap-10">
      <div className="space-y-1.5">
        <h2 className="font-sans text-base font-semibold">Email</h2>
        <p className="text-sm text-muted-foreground">
          Order emails go out through Resend&apos;s free sandbox, which only delivers to your own inbox. Every email,
          sent or not, is kept in the{" "}
          <Link href="/admin/emails" className="underline underline-offset-4 hover:text-foreground">
            Email outbox
          </Link>
          .
        </p>
      </div>

      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-border p-4">
          {recipient ? (
            <CircleCheckIcon className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
          ) : (
            <CircleDashedIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
          )}
          <div className="min-w-0 text-sm">
            <p className="font-medium">{recipient ? "Connected" : "Not set up"}</p>
            {recipient ? (
              <p className="text-muted-foreground">
                Emails to <span className="break-all font-medium text-foreground">{recipient}</span> are delivered,
                such as orders you place with that address. Emails to other customers stay in the outbox.
              </p>
            ) : (
              <p className="text-muted-foreground">
                Add <code className="text-xs">RESEND_API_KEY</code>, <code className="text-xs">EMAIL_FROM</code> and{" "}
                <code className="text-xs">EMAIL_DEV_RECIPIENT</code> to the environment, then redeploy. Until then,
                emails are only recorded in the outbox.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <p className="text-xs text-muted-foreground">
            {recipient ? "Sends a short test message to your inbox. It isn't added to the outbox." : "Set up email to send a test."}
          </p>
          <Button type="button" variant="outline" onClick={onTest} disabled={!recipient || pending}>
            {pending ? <Spinner data-icon="inline-start" /> : <SendIcon data-icon="inline-start" />}
            Send a test email
          </Button>
        </div>
      </div>
    </section>
  )
}
