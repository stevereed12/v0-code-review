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
  SAMPLE_SOURCES,
  SAMPLE_TAPE,
  SAMPLE_TLDR,
  SAMPLE_WATCHLIST,
} from "@/lib/sample-brief"

const description =
  "Read a dated sample of the White 80 daily pre-market brief, with source-linked futures, catalysts, and watchlist notes delivered before the opening bell."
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
const secondary =
  "inline-flex min-h-12 w-full items-center justify-center rounded-full border border-border bg-card px-5 py-3 text-center text-sm font-semibold sm:w-auto"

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

export default function SampleBriefPage() {
  return (
    <div className="landing min-h-screen overflow-x-clip bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 sm:px-6 sm:pb-20 sm:pt-10">
        <header className="space-y-4 border-b border-border pb-6">
          <p className={eyebrow}>White 80 · Daily pre-market brief</p>
          <h1 className="text-[2rem] font-semibold leading-[1.1] tracking-tight text-balance sm:text-5xl">
            A real White 80 brief, before the open.
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            This is a dated public sample of The Daily — the source-linked pre-market brief members get on trading days,
            scheduled for {DELIVERY.premarket}.
          </p>
          <p className="font-mono text-xs leading-relaxed text-muted-foreground">
            <time dateTime={SAMPLE_BRIEF.sessionDate}>{SAMPLE_BRIEF.sessionLabel}</time>
            {" · "}Archived sample · {SAMPLE_BRIEF.capturedLabel} · Not live quotes
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Visitor member={<Link href="/dashboard/morning-edition" className="font-semibold underline">Open The Daily</Link>}><TrialCta id="sample-brief-hero-cta" /></Visitor>
            <a className={secondary} href="#brief">
              Jump to the brief
            </a>
          </div>
          <Visitor><p className="text-sm text-muted-foreground">{priceLine} Card required at checkout. Nothing is charged for {NEWSLETTER.trialDays} days.</p></Visitor>
          <Disclaimer compact />
        </header>

        <article id="brief" aria-label="White 80 Daily Brief public sample" className="mt-8 scroll-mt-20 space-y-6">
          <section aria-labelledby="tldr-heading" className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <p className={eyebrow}>01 / TL;DR</p>
            <h2 id="tldr-heading" className="mt-2 text-xl font-semibold sm:text-2xl">
              Tech futures led a modest rebound
            </h2>
            <ul className="mt-3 space-y-2.5">
              {SAMPLE_TLDR.map((item) => (
                <li key={item} className="flex gap-2.5 text-[15px] leading-relaxed sm:text-base">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="premarket-heading" className="overflow-hidden rounded-2xl border border-border bg-card">
            <header className="border-b border-border px-4 py-4 sm:px-6 sm:py-5">
              <p className={eyebrow}>02 / Premarket snapshot</p>
              <h2 id="premarket-heading" className="mt-2 text-xl font-semibold sm:text-2xl">
                Futures, one stock, and the 10-year
              </h2>
              <p className={body}>
                Figures below are published snapshots from that morning, with the source and timestamp. They are not live
                quotes.
              </p>
            </header>
            <ul className="divide-y divide-border">
              {SAMPLE_TAPE.map((row) => {
                const move = row.move == null ? null : readMove(row.move)
                return (
                  <li key={row.label} className="flex items-start justify-between gap-3 px-4 py-3 sm:px-6">
                    <div className="min-w-0">
                      <p className="font-medium leading-snug">{row.label}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {row.time}
                        {" · "}
                        <a className="underline underline-offset-2" href={row.url}>
                          {row.source}
                        </a>
                      </p>
                    </div>
                    <p
                      className="shrink-0 font-mono text-sm font-semibold sm:text-base"
                      style={move ? { color: moveInkVar(move.direction) } : undefined}
                    >
                      {row.move == null ? row.value : formatPercentMove(row.move)}
                    </p>
                  </li>
                )
              })}
            </ul>
          </section>

          <section aria-labelledby="catalysts-heading" className="space-y-3">
            <div>
              <p className={eyebrow}>03 / Top catalysts</p>
              <h2 id="catalysts-heading" className="mt-2 text-xl font-semibold sm:text-2xl">
                What was actually in play
              </h2>
            </div>
            {SAMPLE_CATALYSTS.map((item) => (
              <article key={item.title} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <h3 className="text-base font-semibold leading-snug sm:text-lg">{item.title}</h3>
                <p className={body}>{item.body}</p>
                <a className="mt-3 inline-block text-sm underline underline-offset-4" href={item.url}>
                  {item.source} ↗
                </a>
              </article>
            ))}
          </section>

          <section aria-labelledby="watchlist-heading" className="space-y-3">
            <div>
              <p className={eyebrow}>04 / Watchlist</p>
              <h2 id="watchlist-heading" className="mt-2 text-xl font-semibold sm:text-2xl">
                Setup, trigger, and what would break the read
              </h2>
              <p className={body}>
                These are research watchpoints from the archived sample, not trade calls. Member editions use the same
                structure: ticker, setup, catalyst, trigger, and invalidation.
              </p>
            </div>
            {SAMPLE_WATCHLIST.map((card) => (
              <article key={card.ticker} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-mono text-xl font-semibold tracking-tight">{card.ticker}</h3>
                  <p className="rounded-full border border-border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide">
                    {card.bias}
                  </p>
                </div>
                <dl className="mt-3 space-y-2.5 text-[15px] leading-relaxed sm:text-base">
                  <div>
                    <dt className="font-semibold">Setup</dt>
                    <dd className="text-muted-foreground">{card.setup}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Catalyst</dt>
                    <dd className="text-muted-foreground">{card.catalyst}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Trigger</dt>
                    <dd className="text-muted-foreground">{card.trigger}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Invalidation / risk</dt>
                    <dd className="text-muted-foreground">{card.invalidation}</dd>
                  </div>
                </dl>
                <a className="mt-3 inline-block text-sm underline underline-offset-4" href={card.url}>
                  {card.source} ↗
                </a>
              </article>
            ))}
          </section>

          <section aria-labelledby="flip-heading" className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <p className={eyebrow}>05 / What would change the read</p>
            <h2 id="flip-heading" className="mt-2 text-xl font-semibold sm:text-2xl">
              Watch yields alongside tech
            </h2>
            <p className={body}>
              Broad participation with steady yields would be more useful evidence than a narrow chip rebound. If yields
              rose and the rebound stayed concentrated, the stronger read would need more support.
            </p>
            <a className="mt-3 inline-block text-sm underline underline-offset-4" href={SAMPLE_SOURCES.fed}>
              Federal Reserve calendar ↗
            </a>
          </section>
        </article>

        <Visitor><aside className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-7" aria-label="White 80 trial">
          <p className={eyebrow}>Full trading-day edition</p>
          <h2 className="mt-2 text-2xl font-semibold">Get the next brief before the open.</h2>
          <p className={body}>
            Members get The Daily on trading days by email and in the dashboard, plus Rocket Board issuer research and
            the Asymmetry scenario lab. This page stays a dated public sample.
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
