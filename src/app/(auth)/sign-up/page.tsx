import type { Metadata } from "next"
import Link from "next/link"

import { AuthHeading, SignUpForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Create an account" }

export default function SignUpPage() {
  return (
    <>
      <AuthHeading
        title="Create an account"
        description={
          <>
            Track orders, save a wishlist and check out faster. Already have one?{" "}
            <Link href="/sign-in" className="font-medium text-foreground underline-offset-4 hover:underline">
              Sign in
            </Link>
          </>
        }
      />
      <SignUpForm />
    </>
  )
}
