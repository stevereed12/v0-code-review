import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/newsletter/site-header"
import { SiteFooter } from "@/components/white80/site-footer"
import { SAMPLE_BRIEF_PATH } from "@/lib/growth"
import { NEWSLETTER } from "@/lib/newsletter"

const description = "Read a dated, source-linked example of the White 80 Daily Brief, with premarket numbers, an AI watchpoint and what would change the read."
export const metadata: Metadata = {
  title: "Sample Daily Brief | White 80",
  description,
  alternates: { canonical: SAMPLE_BRIEF_PATH },
  openGraph: { title: "Read a sample White 80 Daily Brief", description, url: SAMPLE_BRIEF_PATH, type: "article" },
  twitter: { card: "summary", title: "Read a sample White 80 Daily Brief", description },
}

const reuters = "https://www.reuters.com/business/wall-st-futures-edge-up-ai-firms-recover-fed-focus-2026-12-08/"
const barrons = "https://www.barrons.com/articles/tesla-stock-price-spacex-deal-0bdc1d6d"
const investopedia = "https://www.investopedia.com/5-things-to-know-stock-market-december-08-2026-12351715"
const fed = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm"
const tape = [
  { label: "S&P 500 futures", value: "+0.24%", time: "As of 8:47 a.m. ET", source: "Reuters", url: reuters },
  { label: "Nasdaq-100 futures", value: "+0.44%", time: "As of 8:47 a.m. ET", source: "Reuters", url: reuters },
  { label: "Dow futures", value: "+0.09%", time: "As of 8:47 a.m. ET", source: "Reuters", url: reuters },
  { label: "Tesla (TSLA)", value: "$362.69", time: "Reported 7:36 a.m. ET", source: "Barron’s", url: barrons },
  { label: "10-year Treasury yield", value: "5.013%", time: "Reported 8:20 a.m. ET", source: "Investopedia", url: investopedia },
] as const
const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(NEWSLETTER.priceInCents / 100)
const eyebrow = "font-mono text-xs uppercase tracking-widest text-muted-foreground"
const body = "mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base"
const action = "inline-flex w-fit rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"

export default function SampleBriefPage() {
  return (
    <div className="landing min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        <header className="border-b border-border pb-9">
          <p className={eyebrow}>White 80 Research / Public sample</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">The Daily Brief</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">A short example of how White 80 separates what moved, why it might matter, and what to check next.</p>
          <p className="mt-4 font-mono text-xs text-muted-foreground"><time dateTime="2026-12-08">December 8, 2026</time> · Historical premarket snapshot · Not live</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <a className={action} href="/#signup" data-placement="sample-brief">Start your 7-day free trial</a>
            <span className="text-sm text-muted-foreground">{price}/month after trial. Cancel anytime.</span>
          </div>
        </header>

        <article aria-label="White 80 Daily Brief public sample" className="mt-8 space-y-7">
          <section aria-labelledby="premarket-heading" className="overflow-hidden rounded-2xl border border-border bg-card">
            <header className="border-b border-border px-5 py-6 sm:px-7">
              <p className={eyebrow}>01 / Premarket snapshot</p>
              <h2 id="premarket-heading" className="mt-2 text-2xl font-semibold">Tech futures led a modest rebound</h2>
              <p className={body}>Nasdaq-100 futures were up more than the Dow at 8:47 a.m. ET. Tesla was still under pressure in a separate snapshot after merger talks with SpaceX ended.</p>
            </header>
            <table className="w-full table-fixed text-left text-sm">
              <thead className="sr-only"><tr><th scope="col">Instrument and source</th><th scope="col">Published figure</th></tr></thead>
              <tbody className="divide-y divide-border">
                {tape.map(row => (
                  <tr key={row.label}>
                    <th scope="row" className="w-2/3 px-5 sm:w-3/4 py-3 font-medium sm:px-7">
                      {row.label}
                      <span className="mt-1 block text-xs font-normal text-muted-foreground">{row.time} · <a className="underline underline-offset-2" href={row.url}>{row.source}</a></span>
                    </th>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-mono font-semibold sm:px-7">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="grid gap-5 md:grid-cols-2">
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
              <p className={eyebrow}>02 / AI research watchpoint</p>
              <h2 className="mt-2 text-xl font-semibold">A bounce isn’t a filing.</h2>
              <p className={body}>Nvidia was rebounding before the bell, but the quarterly filing was still delayed as the company evaluated internal controls. The useful question was what the filing would disclose, not whether the stock bounced.</p>
              <a className="mt-4 inline-block text-sm underline underline-offset-4" href={reuters}>Reuters reporting ↗</a>
            </section>
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
              <p className={eyebrow}>03 / What would change the read</p>
              <h2 className="mt-2 text-xl font-semibold">Watch yields alongside tech.</h2>
              <p className={body}>The Fed’s December meeting was scheduled for Dec. 8–9. Broad participation with steady yields would be more useful evidence than a narrow chip rebound. If yields rose and the rebound stayed concentrated, the stronger read would need more support.</p>
              <a className="mt-4 inline-block text-sm underline underline-offset-4" href={fed}>Federal Reserve calendar ↗</a>
            </section>
          </div>
        </article>

        <aside className="mt-9 rounded-2xl border border-border bg-card p-6 sm:p-8" aria-label="White 80 trial">
          <p className={eyebrow}>In the full trading-day edition</p>
          <h2 className="mt-2 text-2xl font-semibold">Get the whole brief in your inbox.</h2>
          <p className={body}>The member edition goes deeper on AI research and includes the Rocket Watchlist, material SEC filing analysis when warranted, and a forward outlook.</p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <a className={action} href="/#signup" data-placement="sample-brief">Start your 7-day free trial</a>
            <Link className="text-sm underline underline-offset-4" href="/the-tape-and-the-thesis">Listen to the podcast</Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Card required. {price}/month after trial. Cancel anytime. Research and education, not investment advice.</p>
        </aside>
      </main>
      <SiteFooter />
    </div>
  )
}
