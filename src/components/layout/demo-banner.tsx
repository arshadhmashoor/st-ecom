import { siteConfig } from "@/config/site"

export function DemoBanner() {
  if (!siteConfig.demo.enabled) return null
  return (
    <div className="bg-primary text-primary-foreground">
      <p className="container-page py-2 text-center text-xs tracking-wide">
        {siteConfig.demo.message} Test checkout with card{" "}
        <span className="font-mono font-medium">{siteConfig.demo.testCard}</span>, any future
        date &amp; CVC.
      </p>
    </div>
  )
}
