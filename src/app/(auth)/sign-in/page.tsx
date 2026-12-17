import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AuthHeading, AuthNotice, SignInForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Sign in" }

export default function SignInPage() {
  return (
    <>
      <AuthHeading
        title="Welcome back"
        description={
          <>
            New here?{" "}
            <Link href="/sign-up" className="font-medium text-foreground underline-offset-4 hover:underline">
              Create an account
            </Link>
          </>
        }
      />
      <Suspense>
        <AuthNotice />
      </Suspense>
      <SignInForm />
    </>
  )
}
