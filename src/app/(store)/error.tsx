"use client" // Error boundaries must be Client Components

import { RotateCcwIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"

export default function StoreError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center gap-6 py-20 text-center">
      <p className="text-xs tracking-[0.25em] text-brand uppercase">Something went wrong</p>
      <h1 className="text-4xl sm:text-5xl">We dropped the call.</h1>
      <p className="max-w-md text-muted-foreground">
        This page hit an unexpected error. Try again, or head back to the store.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => retry()}>
          <RotateCcwIcon data-icon="inline-start" /> Try again
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Back to the store</Link>
        </Button>
      </div>
      {digest && <p className="text-xs text-muted-foreground">Reference: {digest}</p>}
    </div>
  )
}
