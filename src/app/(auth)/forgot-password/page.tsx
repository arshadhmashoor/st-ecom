import type { Metadata } from "next"
import Link from "next/link"

import { AuthHeading, ForgotPasswordForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Reset your password" }

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading
        title="Forgot your password?"
        description={
          <>
            Enter your email and we&apos;ll send you a reset link.{" "}
            <Link href="/sign-in" className="font-medium text-foreground underline-offset-4 hover:underline">
              Back to sign in
            </Link>
          </>
        }
      />
      <ForgotPasswordForm />
    </>
  )
}
