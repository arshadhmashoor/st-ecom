"use client"

import { Trash2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, type FormEvent, type ReactNode } from "react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import type { Address } from "@/lib/types"

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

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

export function SettingsForms({ user, address }: { user: { name: string; email: string }; address: Address }) {
  const router = useRouter()
  const profile = useSave("Profile updated")
  const pwd = useSave("Password changed")
  const addr = useSave("Address saved")
  const [confirm, setConfirm] = useState("")
  const [prefs, setPrefs] = useState({ orders: true, newsletter: false, restock: true })

  return (
    <div className="space-y-6">
      <Card title="Profile" description="Your name and email appear on orders and receipts.">
        <form className="space-y-4" onSubmit={profile.onSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="name" label="Full name" defaultValue={user.name} autoComplete="name" />
            <Field id="phone" label="Phone (optional)" type="tel" placeholder="(201) 555-0123" autoComplete="tel" />
          </div>
          <Field id="email" label="Email" type="email" defaultValue={user.email} autoComplete="email" />
          <SaveButton saving={profile.saving} />
        </form>
      </Card>

      <Card title="Password" description="Use at least 8 characters. You'll stay signed in on this device.">
        <form className="space-y-4" onSubmit={pwd.onSubmit}>
          <Field id="current-password" label="Current password" type="password" autoComplete="current-password" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="new-password" label="New password" type="password" autoComplete="new-password" />
            <Field id="confirm-password" label="Confirm new password" type="password" autoComplete="new-password" />
          </div>
          <SaveButton saving={pwd.saving}>Change password</SaveButton>
        </form>
      </Card>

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

      <section className="flex flex-col gap-4 rounded-3xl border border-destructive/30 bg-destructive/5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="space-y-1">
          <h2 className="text-xl">Delete account</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Your profile, wishlist and saved addresses are removed. Past orders are kept without your name for our records.
          </p>
        </div>
        <AlertDialog onOpenChange={() => setConfirm("")}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">
              <Trash2Icon data-icon="inline-start" />
              Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This can&apos;t be undone. Type <strong>DELETE</strong> to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-label="Type DELETE to confirm" />
            <AlertDialogFooter>
              <AlertDialogCancel>Keep my account</AlertDialogCancel>
              <AlertDialogAction
                disabled={confirm !== "DELETE"}
                className="bg-destructive text-white hover:bg-destructive/90"
                onClick={() => {
                  toast("Account deleted", { description: "Demo only: nothing was actually removed." })
                  router.push("/")
                }}
              >
                Delete account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </div>
  )
}
