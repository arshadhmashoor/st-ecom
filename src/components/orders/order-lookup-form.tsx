"use client"

import { SearchIcon } from "lucide-react"
import { useActionState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { lookupOrder, type LookupState } from "@/server/actions/orders"

export function OrderLookupForm({ example }: { example?: { email: string; orderNumber: string } }) {
  const [state, action, pending] = useActionState<LookupState, FormData>(lookupOrder, {})

  return (
    <form action={action} className="space-y-5" noValidate>
      <div className="grid gap-2">
        <Label htmlFor="lookup-email">Email address</Label>
        <Input
          id="lookup-email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.fields?.email}
          placeholder="you@example.com"
          className="h-11 bg-card"
          aria-invalid={!!state.error}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="lookup-number">Order number</Label>
        <Input
          id="lookup-number"
          name="orderNumber"
          defaultValue={state.fields?.orderNumber}
          placeholder="CR-100123"
          className="h-11 bg-card uppercase placeholder:normal-case"
          aria-invalid={!!state.error}
          aria-describedby="lookup-help"
        />
        <p id="lookup-help" className="text-xs text-muted-foreground">
          You&apos;ll find it in your order confirmation email.
        </p>
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11 w-full" disabled={pending}>
        {pending ? <Spinner data-icon="inline-start" /> : <SearchIcon data-icon="inline-start" />}
        Find my order
      </Button>
      {example && (
        <p className="rounded-xl bg-secondary/70 px-4 py-3 text-xs text-muted-foreground">
          Demo: try <span className="font-mono text-foreground">{example.orderNumber}</span> with{" "}
          <span className="font-mono text-foreground">{example.email}</span>
        </p>
      )}
    </form>
  )
}
