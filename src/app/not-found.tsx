import Link from "next/link"

import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="container-page flex min-h-[70vh] flex-col items-center justify-center gap-6 text-center">
      <p className="text-xs tracking-[0.25em] text-brand uppercase">404</p>
      <h1 className="text-4xl sm:text-5xl">This page lost its signal.</h1>
      <p className="max-w-md text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <Button asChild>
        <Link href="/">Back to the store</Link>
      </Button>
    </main>
  )
}
