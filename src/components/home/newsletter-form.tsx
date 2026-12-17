"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

// Demo only: nothing is stored or sent yet.
export function NewsletterForm() {
  const [email, setEmail] = useState("")
  return (
    <form
      className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault()
        toast.success("You're on the list", {
          description: `We'll write to ${email}. (Demo store: nothing is actually sent.)`,
        })
        setEmail("")
      }}
    >
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <Input
        id="newsletter-email"
        type="email"
        required
        autoComplete="email"
        placeholder="Your email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="h-12 bg-card"
      />
      <Button type="submit" size="lg" className="h-12 px-7 text-xs font-semibold tracking-[0.14em] uppercase">
        Subscribe
      </Button>
    </form>
  )
}
