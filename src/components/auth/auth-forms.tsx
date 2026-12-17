"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { EyeIcon, EyeOffIcon, MailCheckIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type ComponentProps } from "react"
import { useForm, type FieldValues, type Path, type UseFormReturn } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

// Demo-only submit handlers: Neon Auth (email/password + Google) replaces them in Milestone 3.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const DEMO_NOTE = "Demo only: sign-in arrives with Neon Auth. You're browsing as the demo account."

const password = z.string().min(8, "Use at least 8 characters.")

// Field helpers accept any form shape; the resolver has already typed the values.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyForm<T extends FieldValues> = UseFormReturn<T, any, any>

function TextField<T extends FieldValues>({
  rhf: form,
  name,
  label,
  hint,
  aside,
  ...input
}: {
  rhf: AnyForm<T>
  name: Path<T>
  label: string
  hint?: string
  aside?: React.ReactNode
} & Omit<ComponentProps<"input">, "form">) {
  const error = form.formState.errors[name]?.message as string | undefined
  const id = `field-${name}`
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {aside}
      </div>
      <Input
        id={id}
        className="h-11 bg-card"
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...input}
        {...form.register(name)}
      />
      {error ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

function PasswordField<T extends FieldValues>(props: {
  rhf: AnyForm<T>
  name: Path<T>
  label: string
  hint?: string
  aside?: React.ReactNode
  autoComplete: string
}) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <TextField {...props} type={shown ? "text" : "password"} className="h-11 bg-card pr-11" />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute top-7 right-1.5 text-muted-foreground"
        aria-label={shown ? "Hide password" : "Show password"}
        onClick={() => setShown((s) => !s)}
      >
        {shown ? <EyeOffIcon /> : <EyeIcon />}
      </Button>
    </div>
  )
}

function GoogleButton({ label }: { label: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="h-11 w-full bg-card"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        await wait(700)
        setBusy(false)
        toast("Google sign-in isn't connected yet", { description: DEMO_NOTE })
      }}
    >
      {busy ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden className="size-4">
          <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.7-4.9h-4v3.1A12 12 0 0 0 12 24Z" />
          <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
          <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
        </svg>
      )}
      {label}
    </Button>
  )
}

function Divider() {
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      or with email
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}

export function AuthHeading({ title, description }: { title: string; description: React.ReactNode }) {
  return (
    <div className="mb-8 space-y-2">
      <h1 className="text-4xl">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

function Submit({ busy, children, className }: { busy: boolean; children: React.ReactNode; className?: string }) {
  return (
    <Button type="submit" size="lg" className={cn("h-11 w-full", className)} disabled={busy}>
      {busy && <Spinner data-icon="inline-start" />}
      {children}
    </Button>
  )
}

/* Sign in */

const signInSchema = z.object({ email: z.email("Enter a valid email."), password: z.string().min(1, "Enter your password.") })

export function SignInForm() {
  const router = useRouter()
  const form = useForm({ resolver: zodResolver(signInSchema), defaultValues: { email: "amara.perera@example.com", password: "" } })
  return (
    <div className="space-y-6">
      <GoogleButton label="Continue with Google" />
      <Divider />
      <form
        className="space-y-5"
        noValidate
        onSubmit={form.handleSubmit(async () => {
          await wait(800)
          toast.success("Welcome back, Amara", { description: DEMO_NOTE })
          router.push("/account")
        })}
      >
        <TextField rhf={form} name="email" label="Email" type="email" autoComplete="email" />
        <PasswordField rhf={form}
          name="password"
          label="Password"
          autoComplete="current-password"
          aside={
            <Link href="/forgot-password" className="text-xs text-muted-foreground hover:text-brand">
              Forgot password?
            </Link>
          }
        />
        <div className="flex items-center gap-2">
          <Checkbox id="remember" defaultChecked />
          <Label htmlFor="remember" className="font-normal">
            Keep me signed in
          </Label>
        </div>
        <Submit busy={form.formState.isSubmitting}>Sign in</Submit>
      </form>
    </div>
  )
}

/* Sign up */

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Enter your name."),
  email: z.email("Enter a valid email."),
  password,
  terms: z.literal(true, { error: "Please accept the terms to continue." }),
})

export function SignUpForm() {
  const router = useRouter()
  const form = useForm<z.input<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "", terms: false as unknown as true },
  })
  const termsError = form.formState.errors.terms?.message
  return (
    <div className="space-y-6">
      <GoogleButton label="Sign up with Google" />
      <Divider />
      <form
        className="space-y-5"
        noValidate
        onSubmit={form.handleSubmit(async (v) => {
          await wait(900)
          toast.success(`Welcome, ${v.name.split(" ")[0]}`, { description: DEMO_NOTE })
          router.push("/account")
        })}
      >
        <TextField rhf={form} name="name" label="Full name" autoComplete="name" />
        <TextField rhf={form} name="email" label="Email" type="email" autoComplete="email" />
        <PasswordField rhf={form} name="password" label="Password" autoComplete="new-password" hint="At least 8 characters." />
        <div className="space-y-1">
          <div className="flex items-start gap-2">
            <Checkbox
              id="terms"
              className="mt-0.5"
              aria-invalid={!!termsError}
              onCheckedChange={(v) => form.setValue("terms", (v === true) as true, { shouldValidate: true })}
            />
            <Label htmlFor="terms" className="leading-snug font-normal text-muted-foreground">
              I agree to the{" "}
              <Link href="/legal/terms" className="text-foreground underline underline-offset-4">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/legal/privacy" className="text-foreground underline underline-offset-4">
                privacy policy
              </Link>
              .
            </Label>
          </div>
          {termsError && <p className="text-xs text-destructive">{termsError}</p>}
        </div>
        <Submit busy={form.formState.isSubmitting}>Create account</Submit>
      </form>
    </div>
  )
}

/* Forgot password */

const forgotSchema = z.object({ email: z.email("Enter a valid email.") })

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null)
  const form = useForm({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } })

  if (sentTo) {
    return (
      <div className="space-y-5 rounded-2xl bg-secondary/70 p-6 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-card">
          <MailCheckIcon className="size-5 text-brand" />
        </span>
        <p className="text-sm">
          If an account exists for <strong>{sentTo}</strong>, a reset link is on its way. It expires in 1 hour.
        </p>
        <Button variant="outline" asChild className="w-full">
          <Link href="/reset-password?token=demo">Open the demo reset link</Link>
        </Button>
      </div>
    )
  }

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={form.handleSubmit(async (v) => {
        await wait(800)
        setSentTo(v.email)
      })}
    >
      <TextField rhf={form} name="email" label="Email" type="email" autoComplete="email" />
      <Submit busy={form.formState.isSubmitting}>Send reset link</Submit>
    </form>
  )
}

/* Reset password */

const resetSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match." })

export function ResetPasswordForm() {
  const router = useRouter()
  const form = useForm({ resolver: zodResolver(resetSchema), defaultValues: { password: "", confirm: "" } })
  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={form.handleSubmit(async () => {
        await wait(800)
        toast.success("Password updated", { description: "Sign in with your new password." })
        router.push("/sign-in")
      })}
    >
      <PasswordField rhf={form} name="password" label="New password" autoComplete="new-password" hint="At least 8 characters." />
      <PasswordField rhf={form} name="confirm" label="Confirm new password" autoComplete="new-password" />
      <Submit busy={form.formState.isSubmitting}>Update password</Submit>
    </form>
  )
}
