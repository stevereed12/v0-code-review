import type { Metadata } from "next"
import { SiteHeader } from "@/components/newsletter/site-header"
import { PlanOffer } from "@/components/newsletter/visitor"
import { Hero } from "@/components/newsletter/hero"
import { BriefsSection } from "@/components/newsletter/briefs-section"
import Link from "next/link"
import { PricingSection } from "@/components/newsletter/pricing-section"
import { SignupSection } from "@/components/newsletter/signup-section"
import { FaqSection } from "@/components/newsletter/faq-section"
import { SiteFooter } from "@/components/white80/site-footer"
import { homeMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = homeMetadata

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main>
        <Hero />
        <BriefsSection />
        <section className="mx-auto max-w-6xl px-4 py-12"><div className="rounded-2xl border border-border bg-card p-7"><p className="text-xs uppercase tracking-widest text-muted-foreground">White 80 Research</p><h2 className="mt-2 text-2xl font-semibold">How we read the market.</h2><p className="mt-3 text-muted-foreground">Learn how to read filings, compare scenarios and test the assumptions behind a thesis.</p><Link className="mt-4 inline-block font-semibold underline" href="/research">Explore research guides →</Link></div></section>
        <PlanOffer>
          <PricingSection />
          <SignupSection />
        </PlanOffer>
        <FaqSection />
      </main>
      <SiteFooter />
    </div>
  )
}
