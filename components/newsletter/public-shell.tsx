import type { ReactNode } from "react"
import { SiteHeader } from "@/components/newsletter/site-header"
import { SiteFooter } from "@/components/white80/site-footer"

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="landing min-h-screen bg-background text-foreground">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  )
}
