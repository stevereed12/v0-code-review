import type { Metadata } from "next"
import Link from "next/link"
import { articles, SAMPLE_BRIEF_PATH } from "@/lib/growth"
import { SiteHeader } from "@/components/newsletter/site-header"
import { SiteFooter } from "@/components/white80/site-footer"

export const metadata: Metadata = {
  title: "Research guides | White 80",
  description: "Public educational guides to market research, SEC filings, scenario analysis and risk.",
  alternates: { canonical: "/research" },
}

export default function Research() {
  return (
    <div className="min-h-screen bg-background text-foreground [--muted-foreground:#bab9af]">
      <SiteHeader />
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-12 md:py-16">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">White 80 / Education</p>
        <h1 className="text-4xl font-semibold sm:text-5xl">Research guides</h1>
        <p className="max-w-2xl text-muted-foreground">Learn our research framework. These guides are educational, not the paid daily edition.</p>
        <Link href={SAMPLE_BRIEF_PATH} className="inline-block text-sm font-semibold text-primary underline underline-offset-4">
          See the framework in a sample daily brief →
        </Link>
        <div className="grid gap-5 md:grid-cols-2">
          {articles.map((article) => (
            <Link key={article.slug} href={"/research/" + article.slug}
              className="flex flex-col rounded-2xl border border-border bg-card p-6 text-card-foreground transition-colors hover:border-primary">
              <h2 className="text-xl font-semibold">{article.title}</h2>
              <p className="mt-3 grow leading-relaxed text-muted-foreground">{article.description}</p>
              <p className="mt-4 font-semibold text-primary underline underline-offset-4">Read guide →</p>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
