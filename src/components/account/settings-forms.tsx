"use client"

import { LayoutDashboardIcon, ShieldIcon, Trash2Icon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type FormEvent, type ReactNode } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { authClient, authErrorMessage, runAuth } from "@/lib/auth/client"
import type { Address } from "@/lib/types"

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Submit handler with a busy flag; `run` returns false to keep the form as it is. */
function useAction(run: (data: FormData, form: HTMLFormElement) => Promise<boolean | void>) {
  const [saving, setSaving] = useState(false)
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    setSaving(true)
    try {
      await run(new FormData(form), form)
    } finally {
      setSaving(false)
    }
  }
  return { saving, onSubmit }
}

function Card({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 rounded-3xl border border-border bg-card p-6 sm:p-7 md:grid-cols-[14rem_1fr] md:gap-10">
      <div className="space-y-1.5">
        <h2 className="text-xl">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  )
}

function Field({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} className="h-10" {...props} />
    </div>
  )
}

/** For the address and email preferences, which are sample-only until the database is connected. */
function useSave(message: string) {
  const [saving, setSaving] = useState(false)
  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    await wait(700)
    setSaving(false)
    toast.success(message, { description: "Demo only: changes aren't stored yet." })
  }
  return { saving, onSubmit }
}

function SaveButton({ saving, children = "Save changes" }: { saving: boolean; children?: ReactNode }) {
  return (
    <Button type="submit" disabled={saving}>
      {saving && <Spinner data-icon="inline-start" />}
      {children}
    </Button>
  )
}

export function SettingsForms({
  user,
  isAdmin,
  hasPassword,
  address,
}: {
  user: { name: string; email: string }
  /** Admins manage the store, so they don't get the account deletion request. */
  isAdmin: boolean
  /** False for accounts that only sign in with Google: there is no password to change. */
  hasPassword: boolean
  address: Address
}) {
  const router = useRouter()
  const profile = useAction(async (data) => {
    const name = String(data.get("name") ?? "").trim()
    if (name.length < 2) return void toast.error("Enter your full name.")
    const { error } = await runAuth(() => authClient.updateUser({ name }))
    if (error) return void toast.error("Couldn't update your profile", { description: authErrorMessage(error) })
    toast.success("Profile updated")
    router.refresh()
  })
  const pwd = useAction(async (data, form) => {
    const currentPassword = String(data.get("current-password") ?? "")
    const newPassword = String(data.get("new-password") ?? "")
    if (!currentPassword) return void toast.error("Enter your current password.")
    if (newPassword.length < 8) return void toast.error("Use at least 8 characters for the new password.")
    if (newPassword !== data.get("confirm-password")) return void toast.error("The new passwords don't match.")
    const { error } = await runAuth(() => authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true }))
    if (error) return void toast.error("Couldn't change your password", { description: authErrorMessage(error) })
    form.reset()
    toast.success("Password changed", { description: "Other devices have been signed out." })
  })
  const addr = useSave("Address saved")
  const [prefs, setPrefs] = useState({ orders: true, newsletter: false, restock: true })

  return (
    <div className="space-y-6">
      <Card title="Profile" description="Your name and email appear on orders and receipts.">
        <form className="space-y-4" onSubmit={profile.onSubmit}>
          <Field id="name" name="name" label="Full name" defaultValue={user.name} autoComplete="name" required minLength={2} />
          <div className="grid gap-2">
            <Field id="email" label="Email" type="email" value={user.email} readOnly aria-describedby="email-hint" className="h-10 bg-muted/50" />
            <p id="email-hint" className="text-xs text-muted-foreground">
              Your sign-in email. Contact us if you need to change it.
            </p>
          </div>
          <SaveButton saving={profile.saving} />
        </form>
      </Card>

      {hasPassword ? (
        <Card title="Password" description="Use at least 8 characters. You'll stay signed in on this device.">
          <form className="space-y-4" onSubmit={pwd.onSubmit}>
            <Field id="current-password" name="current-password" label="Current password" type="password" autoComplete="current-password" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="new-password" name="new-password" label="New password" type="password" autoComplete="new-password" />
              <Field id="confirm-password" name="confirm-password" label="Confirm new password" type="password" autoComplete="new-password" />
            </div>
            <SaveButton saving={pwd.saving}>Change password</SaveButton>
          </form>
        </Card>
      ) : (
        <Card title="Password" description="How you sign in to this account.">
          <p className="text-sm text-muted-foreground">
            You sign in with Google, so there&apos;s no password to manage here. Your Google account&apos;s security settings
            apply instead.
          </p>
        </Card>
      )}

      <Card title="Shipping address" description="Used as the default at checkout. We ship within the US.">
        <form className="space-y-4" onSubmit={addr.onSubmit}>
          <Field id="line1" label="Street address" defaultValue={address.line1} autoComplete="address-line1" />
          <Field id="line2" label="Apartment, suite (optional)" defaultValue={address.line2} autoComplete="address-line2" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="city" label="City" defaultValue={address.city} autoComplete="address-level2" />
            <Field id="state" label="State" defaultValue={address.state} autoComplete="address-level1" />
            <Field id="zip" label="ZIP code" defaultValue={address.postalCode} autoComplete="postal-code" />
          </div>
          <SaveButton saving={addr.saving}>Save address</SaveButton>
        </form>
      </Card>

      <Card title="Email preferences" description="Order emails are always sent; everything else is up to you.">
        <ul className="divide-y divide-border">
          {[
            { key: "orders", label: "Order updates", hint: "Confirmations, shipping and delivery", locked: true },
            { key: "restock", label: "Back in stock & price drops", hint: "For items on your wishlist" },
            { key: "newsletter", label: "The Royal Circle newsletter", hint: "New arrivals and setup ideas, monthly" },
          ].map((p) => (
            <li key={p.key} className="flex items-center justify-between gap-4 py-3.5 first:pt-0">
              <Label htmlFor={`pref-${p.key}`} className="flex-col items-start gap-0.5 font-normal">
                <span className="font-medium">{p.label}</span>
                <span className="text-xs text-muted-foreground">{p.hint}</span>
              </Label>
              <Switch
                id={`pref-${p.key}`}
                checked={prefs[p.key as keyof typeof prefs]}
                disabled={p.locked}
                onCheckedChange={(v) => {
                  setPrefs((s) => ({ ...s, [p.key]: v }))
                  toast(v ? `Subscribed to ${p.label.toLowerCase()}` : `Unsubscribed from ${p.label.toLowerCase()}`)
                }}
              />
            </li>
          ))}
        </ul>
      </Card>

      {isAdmin ? (
        <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-xl">
              <ShieldIcon className="size-4.5 text-brand" aria-hidden />
              Store admin
            </h2>
            <p className="max-w-md text-sm text-muted-foreground">
              This account runs the store, so it can&apos;t be deleted from here. Admin access comes from the ADMIN_EMAILS
              setting.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/admin">
              <LayoutDashboardIcon data-icon="inline-start" />
              Open dashboard
            </Link>
          </Button>
        </section>
      ) : (
        <section className="flex flex-col gap-4 rounded-3xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="space-y-1">
            <h2 className="text-xl">Delete account</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Email us from your sign-in address and we&apos;ll delete your account and profile within 7 days. Past orders
              are kept without your name for our records.
            </p>
          </div>
          <Button variant="destructive" asChild>
            <a href={`mailto:hello@example.com?subject=${encodeURIComponent("Delete my account")}&body=${encodeURIComponent(`Please delete the account for ${user.email}.`)}`}>
              <Trash2Icon data-icon="inline-start" />
              Request deletion
            </a>
          </Button>
        </section>
      )}
    </div>
  )
}
