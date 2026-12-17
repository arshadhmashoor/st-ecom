import Image from "next/image"
import Link from "next/link"

import { Logo } from "@/components/layout/logo"
import { storyImage } from "@/lib/mock/catalog"

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen flex-1 lg:grid-cols-[1.05fr_1fr]">
      <aside className="dark relative hidden overflow-hidden bg-background text-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image src={storyImage} alt="" fill sizes="50vw" className="object-cover opacity-45" loading="eager" />
        <div aria-hidden className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-background/70" />
        <div className="relative">
          <Logo />
        </div>
        <figure className="relative max-w-md space-y-4">
          <blockquote className="font-heading text-3xl leading-snug text-balance">
            &ldquo;Beautifully made accessories, and delivery was faster than promised. My new favourite tech shop.&rdquo;
          </blockquote>
          <figcaption className="text-sm text-muted-foreground">Nadia R., verified customer</figcaption>
        </figure>
      </aside>

      <main className="flex flex-col">
        <div className="dark border-b border-brand/25 bg-background px-6 py-3 text-foreground lg:hidden">
          <div className="flex justify-center">
            <Logo />
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="pb-6 text-center text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            ← Back to the store
          </Link>
        </p>
      </main>
    </div>
  )
}
