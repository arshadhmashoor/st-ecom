import type { Metadata } from "next"

import { AuthHeading, ResetPasswordForm } from "@/components/auth/auth-forms"

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } }

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading title="Choose a new password" description="Pick something you don't use on other sites." />
      <ResetPasswordForm />
    </>
  )
}
