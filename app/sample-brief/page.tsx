import type { Metadata } from "next"
import Link from "next/link"
import { Visitor } from "@/components/newsletter/visitor"
import { SiteHeader } from "@/components/newsletter/site-header"
import { SampleBriefStickyCta } from "@/components/newsletter/sample-brief-sticky-cta"
import { SiteFooter } from "@/components/white80/site-footer"
import { SAMPLE_BRIEF_PATH } from "@/lib/growth"
import { DELIVERY, NEWSLETTER } from "@/lib/newsletter"
import { formatPercentMove, moveInkVar, readMove } from "@/lib/move-readout"
import {
  SAMPLE_BRIEF,
  SAMPLE_CATALYSTS,
  SAMPLE_CALENDAR,
  SAMPLE_PLAYS,
  SAMPLE_STORIES,
  SAMPLE_YIELDS,
  SAMPLE_TAPE,
  SAMPLE_TLDR,
  SAMPLE_WATCHLIST,
} from "@/lib/sample-brief"

const description =
  "Explore the December 23 White 80 Brief with four Top Plays, analyst targets, watchlist triggers, premarket futures and the day’s economic calendar."
export const metadata: Metadata = {
  title: "Sample Daily Brief | White 80",
  description,
  alternates: { canonical: SAMPLE_BRIEF_PATH },
  openGraph: { title: "Read a sample White 80 Daily Brief", description, url: SAMPLE_BRIEF_PATH, type: "article" },
  twitter: { card: "summary", title: "Read a sample White 80 Daily Brief", description },
}

const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
  NEWSLETTER.priceInCents / 100,
)
const trialCta = `Start your ${NEWSLETTER.trialDays}-day free trial`
const priceLine = `${price}/month after trial. Cancel anytime.`
const eyebrow = "font-mono text-[11px] uppercase tracking-widest text-muted-foreground"
const body = "mt-2 text-[15px] leading-relaxed text-muted-foreground sm:text-base"
const action =
  "inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground sm:w-auto"

function TrialCta({ className = action, id }: { className?: string; id?: string }) {
  return (
    <a id={id} className={className} href="/#signup" data-placement="sample-brief">
      {trialCta}
    </a>
  )
}

function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      className={compact ? "rounded-xl border border-border bg-card px-4 py-3" : "rounded-2xl border border-border bg-card p-4 sm:p-5"}
      aria-label="Not financial advice"
    >
      <p className="text-sm font-semibold leading-snug text-foreground">
        Not financial advice — for informational and educational purposes only; trading involves risk.
      </p>
      {!compact && (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          White 80 is a market research newsletter. Nothing on this page is a recommendation to buy, sell, or hold any
          security, and it is not personalized to your situation. Trading and investing involve risk, including the loss
          of principal.
        </p>
      )}
      <p className="mt-2 text-sm text-muted-foreground">
        <Link className="underline underline-offset-4" href="/terms">
          Terms
        </Link>
        {" · "}
        <Link className="underline underline-offset-4" href="/privacy">
          Privacy
        </Link>
        {" · "}
        <Link className="underline underline-offset-4" href="/faq">
          FAQ
        </Link>
      </p>
    </aside>
  )
}

const source = "text-sm font-medium underline decoration-current/40 underline-offset-4 hover:decoration-current"
const section = "mt-10 scroll-mt-24 sm:mt-14"
const heading = "mt-1 mb-4 text-3xl font-bold tracking-tight sm:text-4xl"
const panel = "min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6"
const grid = "grid gap-4 lg:grid-cols-2"
const number = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

type Stock = (typeof SAMPLE_PLAYS)[number] | (typeof SAMPLE_WATCHLIST)[number]

function StockCard({ stock }: { stock: Stock }) {
  const gap = (stock.target / stock.close - 1) * 100
  const metrics = [
    [SAMPLE_BRIEF.closeLabel + " close", "$" + number.format(stock.close)],
    ["Analyst target", "$" + number.format(stock.target)],
    ["Target vs. close", (gap > 0 ? "+" : "") + number.format(gap) + "%"],
    ["Forward P/E", number.format(stock.forwardPE) + "×"],
  ]
  return (
    <article className={panel + " flex flex-col"}>
      {"style" in stock && (
        <div className="mb-3 flex flex-wrap justify-between gap-2 font-mono text-xs font-medium uppercase text-teal-800">
          <span>{stock.style}</span>
          <span>Screen {stock.score}/100</span>
        </div>
      )}
      <h3 className="flex flex-wrap items-baseline gap-x-3 text-3xl font-bold tracking-tight">
        {stock.ticker} <span className="text-base font-medium tracking-normal text-muted-foreground">{stock.company}</span>
      </h3>
      <p className="mt-3 leading-relaxed">{stock.setup}</p>
      <div className="my-5 rounded-xl bg-secondary p-4">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-4">
          {metrics.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="whitespace-nowrap font-mono text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 border-t border-border pt-3 text-sm">
          {stock.analysts} analysts · Consensus <strong>{stock.rating}</strong>
        </p>
      </div>
      <dl className="space-y-4 pb-5 text-[15px] leading-relaxed">
        {"bullCase" in stock ? (
          <>
            <div><dt className="font-bold text-green-800">Bull case</dt><dd>{stock.bullCase}</dd></div>
            <div><dt className="font-bold text-red-800">Bear case</dt><dd>{stock.bearCase}</dd></div>
          </>
        ) : (
          <div><dt className="font-bold text-teal-800">Trigger</dt><dd>{stock.trigger}</dd></div>
        )}
        <div><dt className="font-bold text-amber-800">What breaks the thesis</dt><dd>{stock.invalidation}</dd></div>
      </dl>
      <footer className="mt-auto flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4">
        <a className={source} href={stock.filing}>SEC filing ↗</a>
        <a className={source} href={stock.history}>Price history ↗</a>
        <a className={source} href={stock.consensus}>Yahoo Finance ↗</a>
      </footer>
    </article>
  )
}

export default function SampleBriefPage() {
  return (
    <div className="landing min-h-screen overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 sm:px-6 sm:pb-20 sm:pt-8">
        <header>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
            <time dateTime={SAMPLE_BRIEF.sessionDate}>{SAMPLE_BRIEF.sessionLabel}</time>
            <span>Archived sample · Not live quotes</span>
          </div>
          <div className="rounded-2xl bg-[#101e1b] p-6 text-[#fafaf7] sm:p-9">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase tracking-wider">
              <p className="text-[#c8ff00]">White 80 / The Daily</p>
              <p className="rounded-full border border-[#ffcb77]/50 px-3 py-1 text-[#ffcb77]">Outlook · {SAMPLE_BRIEF.stance}</p>
            </div>
            <h1 className="mt-6 max-w-3xl text-balance text-4xl font-bold leading-[1.06] tracking-tight sm:text-6xl">
              Power producers won the auction. How much will they keep?
            </h1>
            <p className="mt-5 max-w-2xl leading-relaxed text-[#d3ded9] sm:text-lg">
              Inside the 2029–30 power deals, the inflation number that could move markets, and four companies worth a closer look.
            </p>
            <nav aria-label="Inside this edition" className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-semibold">
              <a className="rounded-full bg-[#c8ff00] px-4 py-3 text-[#101e1b]" href="#plays">4 Top Plays ↓</a>
              <a className="hover:underline" href="#brief">TLDR &amp; futures</a>
              <a className="hover:underline" href="#watchlist">Watchlist</a>
              <a className="hover:underline" href="#catalysts">Catalysts</a>
              <a className="hover:underline" href="#research">AI research</a>
              <a className="hover:underline" href="#calendar">Calendar</a>
            </nav>
          </div>
          <div className="flex flex-col items-start justify-between gap-4 border-b border-border py-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold">Scheduled for delivery every trading day at {DELIVERY.premarket}.</p>
              <Visitor><p className="mt-1 text-sm text-muted-foreground">{priceLine} Card required.</p></Visitor>
            </div>
            <Visitor member={<Link href="/dashboard/morning-edition" className={action}>Open The Daily</Link>}>
              <TrialCta id="sample-brief-hero-cta" />
            </Visitor>
          </div>
        </header>

        <article id="brief" aria-label="White 80 Daily Brief public sample" className="scroll-mt-24">
          <section className="pt-7">
            <h2 className="text-2xl font-bold tracking-tight">TLDR</h2>
            <ul className="mt-3 max-w-3xl space-y-3 leading-relaxed">
              {SAMPLE_TLDR.map((item) => (
                <li key={item.label}><strong>{item.label}.</strong> {item.summary}</li>
              ))}
            </ul>
            <div className="mt-5 max-w-3xl border-l-4 border-amber-500 pl-4 leading-relaxed">
              <strong>What would change our view?</strong> If November’s core PCE price index rose faster month over
              month than it did in October, we’d shift from mixed to risk-off. Higher inflation would make it harder
              for borrowing costs to fall.
            </div>
          </section>

          <section className={section}>
            <p className={eyebrow}>01 / Premarket · {SAMPLE_TAPE[0].time}</p>
            <h2 className={heading}>Futures &amp; yields</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
              {SAMPLE_TAPE.map((row) => {
                const change = (row.value / row.settlement - 1) * 100
                return (
                  <a key={row.symbol} href={row.url} className="rounded-xl border border-border bg-card p-3 hover:border-current sm:p-4">
                    <p className="text-sm text-muted-foreground">{row.label} ↗</p>
                    <p className="mt-2 whitespace-nowrap font-mono text-lg font-semibold sm:text-xl">{number.format(row.value)}</p>
                    <p className="whitespace-nowrap font-mono text-sm" style={{ color: moveInkVar(readMove(change).direction) }}>
                      {formatPercentMove(change)}
                    </p>
                  </a>
                )
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <a href={SAMPLE_BRIEF.treasury} className={source}>Treasury yields (CSV) ↗</a>
              {SAMPLE_YIELDS.map((row) => (
                <span key={row.label}>{row.label} <strong className="font-mono">{number.format(row.value)}%</strong></span>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Yahoo Finance futures versus {SAMPLE_BRIEF.closeLabel} settlement. Treasury yields as of {SAMPLE_BRIEF.closeLabel}.
            </p>
          </section>

          <section id="plays" className={section}>
            <p className={eyebrow}>02 / Company research</p>
            <h2 className={heading}>Top Plays</h2>
            <p className="mb-5 max-w-3xl leading-relaxed">
              Corpay leads our screen, while Flex has the widest gap between its closing price and the analyst target.
              For Flex, the deciding factor is how much debt the new business takes on.
            </p>
            <div className="mb-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              <p>
                Screen scores rank research candidates. Analyst ratings and targets reflect Yahoo Finance consensus as
                of {SAMPLE_BRIEF.closeLabel}. The percentage compares each target with the closing price. Actual returns can differ.
              </p>
              <p className="mt-2">
                Edited for this public sample. We added {SAMPLE_BRIEF.closeLabel} closing prices from Stock Analysis for
                all six companies in Top Plays and the watchlist. Source pages may show newer data.
              </p>
            </div>
            <div className={grid}>
              {SAMPLE_PLAYS.map((stock) => <StockCard key={stock.ticker} stock={stock} />)}
            </div>
          </section>

          <section id="watchlist" className={section}>
            <p className={eyebrow}>03 / Signals</p>
            <h2 className={heading}>On the watchlist</h2>
            <div className={grid}>
              {SAMPLE_WATCHLIST.map((stock) => <StockCard key={stock.ticker} stock={stock} />)}
            </div>
          </section>

          <section id="catalysts" className={section}>
            <p className={eyebrow}>04 / Sector rotation</p>
            <h2 className={heading}>Three catalysts to watch</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {SAMPLE_CATALYSTS.map((item) => (
                <div key={item.title} className={panel + " flex flex-col"}>
                  <h3 className="text-xl font-bold text-teal-800">{item.title}</h3>
                  <p className="mb-4 mt-2 leading-relaxed">{item.summary}</p>
                  <a href={item.url} className={source + " mt-auto"}>{item.source} ↗</a>
                </div>
              ))}
            </div>
          </section>

          <section id="research" className={section}>
            <p className={eyebrow}>05 / AI research</p>
            <h2 className={heading}>Inside the labs</h2>
            <div className={grid}>
              {SAMPLE_STORIES.map((item) => (
                <div key={item.title} className="flex flex-col rounded-2xl bg-[#eef0fc] p-5 sm:p-6">
                  <h3 className="text-xl font-bold leading-snug text-indigo-950">{item.title}</h3>
                  <p className="mb-4 mt-3 leading-relaxed">{item.summary}</p>
                  <a href={item.url} className={source + " mt-auto"}>Read the {item.source} research ↗</a>
                </div>
              ))}
            </div>
          </section>

          <section id="calendar" className={section}>
            <p className={eyebrow}>06 / Economic calendar · Eastern time</p>
            <h2 className={heading}>What’s next</h2>
            <ol className="divide-y divide-border border-y border-border">
              {SAMPLE_CALENDAR.map((item) => (
                <li key={item.time} className="grid gap-2 py-5 sm:grid-cols-[12rem_1fr]">
                  <p className="font-mono text-sm font-semibold text-teal-800">{item.time}</p>
                  <div>
                    <h3 className="text-lg font-bold">{item.title}</h3>
                    <p className={body}>{item.summary}</p>
                    <div className="mt-2 flex gap-4">
                      {item.sources.map((link) => <a key={link.url} className={source} href={link.url}>{link.label} ↗</a>)}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <aside className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#101e1b] p-6 text-white">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#c8ff00]">White 80 podcast</p>
              <h2 className="mt-2 text-2xl font-bold">The Tape &amp; The Thesis</h2>
            </div>
            <a className={source} href={SAMPLE_BRIEF.podcast}>Listen on Spotify ↗</a>
          </aside>
        </article>

        <Visitor><aside className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-7" aria-label="White 80 trial">
          <p className={eyebrow}>Full trading-day edition</p>
          <h2 className="mt-2 text-2xl font-semibold">Get the next brief before the open.</h2>
          <p className={body}>
            Members get The Daily on trading days by email and in the dashboard, plus Rocket Board issuer research and
            the Asymmetry scenario lab.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <TrialCta />
            <Link className="text-sm underline underline-offset-4" href="/the-tape-and-the-thesis">
              Listen to the podcast
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            {priceLine} Card required. Nothing is charged for {NEWSLETTER.trialDays} days.
          </p>
        </aside></Visitor>

        <div className="mt-6">
          <Disclaimer />
        </div>
      </main>

      <Visitor><SampleBriefStickyCta href="/#signup" label={trialCta} priceLine={priceLine} /></Visitor>

      <div className="bg-[#0a0a0a] pb-32 sm:pb-0">
        <SiteFooter />
      </div>
    </div>
  )
}
