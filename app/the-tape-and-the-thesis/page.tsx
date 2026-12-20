import type { Metadata } from "next"
import Link from "next/link"
import { Headphones } from "lucide-react"
import { SiteHeader } from "@/components/newsletter/site-header"
import { SiteFooter } from "@/components/white80/site-footer"
import { Visitor } from "@/components/newsletter/visitor"
import { SAMPLE_BRIEF_PATH } from "@/lib/growth"

export const metadata: Metadata = {
  title: "The Tape & The Thesis | White 80",
  description: "White 80’s market research podcast and companion briefs.",
  alternates: { canonical: "/the-tape-and-the-thesis" },
}

export default function Podcast() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-4xl space-y-7 px-5 py-14 md:py-24">
        <p className="font-mono text-sm uppercase tracking-widest text-primary">White 80 / Podcast</p>
        <h1 className="font-display text-6xl leading-none sm:text-7xl">The Tape &amp; The Thesis<span className="text-primary">.</span></h1>
        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
          Listen to the market discussion, then open the brief to check the numbers, compare the bull and bear cases and read the original sources.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <a href="https://open.spotify.com/show/4FeJKBVNZyDNOqZazV0AiD" rel="noopener noreferrer" target="_blank"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground">
            <Headphones aria-hidden="true" size={19} />Listen on Spotify
          </a>
          <Visitor member={<Link href="/dashboard/morning-edition" className="underline underline-offset-4">Open The Daily</Link>}>
            <Link href={SAMPLE_BRIEF_PATH} className="underline underline-offset-4">Read a sample brief</Link>
          </Visitor>
        </div>
        <Visitor>
          <p className="text-muted-foreground"><a href="/#signup" data-placement="podcast" className="font-medium text-primary underline underline-offset-4">Start your 7-day free trial</a> · $49/month after the trial. Cancel anytime.</p>
        </Visitor>
      </main>
      <SiteFooter />
    </div>
  )
}
