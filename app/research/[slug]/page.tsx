import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { articles } from "@/lib/growth"
import { Visitor } from "@/components/newsletter/visitor"
import { SiteHeader } from "@/components/newsletter/site-header"
import { SiteFooter } from "@/components/white80/site-footer"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const article = articles.find((a) => a.slug === slug)
  if (!article) return {}
  return {
    title: article.title + " | White 80",
    description: article.description,
    alternates: { canonical: "/research/" + slug },
    openGraph: { title: article.title, description: article.description, type: "article" },
  }
}

export default async function Guide({ params }: Props) {
  const { slug } = await params
  const article = articles.find((a) => a.slug === slug)
  if (!article) notFound()
  return (
    <div className="min-h-screen bg-background text-foreground [--muted-foreground:#bab9af]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl space-y-8 px-4 py-12 md:py-16">
        <Link href="/research" className="text-primary underline underline-offset-4">← Research guides</Link>
        <h1 className="text-4xl font-semibold">{article.title}</h1>
        <p className="text-lg text-muted-foreground">{article.description}</p>
        {article.sections.map(([title, body]) => (
          <section key={title}>
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="mt-3 leading-relaxed">{body}</p>
          </section>
        ))}
        {slug === "how-to-read-sec-filings" && (
          <a className="text-primary underline underline-offset-4" href="https://www.sec.gov/edgar/search/" rel="noopener noreferrer">
            SEC EDGAR filing search
          </a>
        )}
        <aside className="rounded-xl border border-border bg-card p-6 text-card-foreground">
          <h2 className="text-xl font-semibold">Put the framework to work.</h2>
          <p className="mt-2 text-muted-foreground">White 80 Pro members get the daily research edition, qualitative issuer cases and scenario lab.</p>
          <Visitor member={<Link href="/dashboard/morning-edition" className="mt-4 inline-block text-primary underline">Open The Daily</Link>}>
          <a href="/#signup" data-placement="research" className="mt-4 inline-block rounded-full bg-primary px-5 py-3 text-primary-foreground">
            Start your 7-day free trial
          </a>
          </Visitor>
        </aside>
        <p className="text-xs text-muted-foreground">Educational information only. Not investment advice.</p>
      </main>
      <SiteFooter />
    </div>
  )
}
