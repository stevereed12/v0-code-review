import { MetricsNav } from "@/components/metrics/metrics-nav"
import { ResearchView } from "@/components/research-edition"
import { getResearchEdition } from "@/lib/morning-edition-data"
import type { Metadata } from "next"
import Link from "next/link"
import ScenarioCalculator from "@/components/asymmetry/scenario-calculator"
import { editionAsymmetry } from "@/lib/asymmetry"
import { getRocketEdition, requireMorningMembership } from "@/lib/morning-edition-data"
import { parseSession } from "@/lib/rocket-board"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Asymmetry Index | White80 Pro", robots: { index: false, follow: false } }
const pct = (n: number) => (n > 0 ? "+" : "") + n.toFixed(1) + "%"
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

export default async function AsymmetryPage({ searchParams }: { searchParams: Promise<{ date?: string | string[] }> }) {
  const admin = await requireMorningMembership("/dashboard/asymmetry")
  const requested = (await searchParams).date
  const date = parseSession(requested)
  if(process.env.WHITE80_UNIFIED_MEMBER_HOME==="1"){
    const ed=(requested===undefined||date)?await getResearchEdition(admin,date??undefined).catch(()=>null):null
    return <ResearchView mode="asymmetry" edition={ed}/>
  }
  const enabled = process.env.WHITE80_ASYMMETRY_LIVE === "1"
  const edition = enabled && (requested === undefined || date) ? await getRocketEdition(admin, date ?? undefined).catch(() => null) : null
  const report = edition ? editionAsymmetry(edition) : null
  return <main className="mx-auto max-w-5xl space-y-6 px-4 py-9 sm:px-8 sm:py-12">
    <nav className="flex flex-wrap gap-4 text-sm text-foreground/75">
      <Link href={date ? `/dashboard/morning-edition?date=${date}` : "/dashboard/morning-edition"}>← The Daily</Link>
      <Link href={date ? `/dashboard/rocket-board?date=${date}` : "/dashboard/rocket-board"}>Rocket Board ↗</Link>
      <MetricsNav />
      {date && <Link href="/dashboard/asymmetry">Latest edition</Link>}
    </nav>
    <header className="space-y-3 border-b border-border pb-6">
      <p className="font-mono text-xs uppercase tracking-widest text-primary">WHITE80 PRO · RISK / REWARD</p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Asymmetry Index<span className="text-primary">.</span></h1>
      <p className="max-w-2xl text-lg text-foreground/75">The potential reward matters. So does what you could lose.</p>
      {report && <p className="font-mono text-xs text-foreground/70">Saved edition · {report.sessionDate}</p>}
    </header>
    <details open className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <summary className="cursor-pointer text-lg font-semibold">Understanding asymmetry · Quick guide</summary>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-foreground/80">
        <p><strong>What it is.</strong> Asymmetry compares the size of a potential gain with a potential loss. A 40% bull-case gain and a 10% bear-case loss give a 4:1 reward-to-risk ratio.</p>
        <p><strong>Why it matters.</strong> A high ratio alone does not mean an opportunity is attractive. A large upside can be unlikely, and the downside can exceed the bear case. Probabilities, evidence and time horizon matter.</p>
        <p><strong>How to use it.</strong> Compare scenarios over the same horizon. Read the bull, base and bear assumptions, inspect the evidence and identify what would invalidate the thesis. Use the lab below to stress-test those assumptions. A high score on Rocket Board is not the same as favorable asymmetry.</p>
        <p><strong>How we calculate.</strong> Each return is (target price / reference price − 1) × 100. The ratio divides the bull return by the absolute bear return. Probability-weighted return is the sum of each return multiplied by its probability. We do not publish probabilities without a defensible method.</p>
      </div>
    </details>
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <p className="font-mono text-xs uppercase tracking-widest text-foreground/65">Market-wide index · 0–100</p>
      <div className="mt-2 flex items-baseline gap-3"><span className="font-mono text-5xl text-foreground/60">—</span><span className="text-sm font-medium">Not scored</span></div>
      <p className="mt-3 text-sm text-foreground/75">{report?.market.reason ?? "A representative market universe and historically calibrated inputs are needed before a market-wide reading can be published."}</p>
      <p className="mt-2 text-xs text-foreground/65">Planned inputs: valuation, earnings revisions, breadth, volatility, liquidity and the distribution of equity scenario returns. No placeholder score is presented as market intelligence.</p>
    </section>
    <section className="space-y-3">
      <h2 className="text-2xl font-semibold">Equity asymmetry</h2>
      {!report?.scenarios.length && <p className="rounded-xl border border-border p-4 text-sm text-foreground/75">{!enabled ? "Published scenario research is not enabled yet." : !edition ? "No saved edition is available for this view." : "No validated numerical scenarios in this edition. " + edition.asymmetry.reason} Use the hypothetical lab below in the meantime.</p>}
      {report?.scenarios.map(s => <details key={s.ticker} className="rounded-xl border border-border bg-card p-5">
        <summary className="cursor-pointer font-mono text-lg">{s.ticker} · {s.metrics.ratio.toFixed(2)}:1 · {s.horizonDays} days</summary>
        <p className="mt-3 text-sm text-foreground/75">Reference: {money.format(s.referencePrice)} · {s.methodology} · Scenario estimates, not forecasts.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">{(["bear","base","bull"] as const).map(k => <div key={k} className="rounded-md border border-border p-3">
          <p className="capitalize text-sm font-semibold">{k} case</p><p className="mt-1 font-mono text-lg">{money.format(s[k].targetPrice)} · {pct(s.metrics.returns[k])}</p><p className="mt-2 text-sm text-foreground/75">{s[k].rationale}</p>
          <ul className="mt-2 space-y-1 text-xs">{s.sources.filter(e => s[k].evidenceIds.includes(e.id)).map(e => <li key={e.id}><a className="underline" href={e.url} target="_blank" rel="noopener noreferrer">{e.title}</a> · {e.source}</li>)}</ul>
        </div>)}</div>
        <p className="mt-4 text-sm"><strong>Invalidation:</strong> {s.invalidation}</p>
        <p className="mt-2 text-xs text-foreground/65">No probability-weighted return or numerical index score without calibrated inputs.</p>
      </details>)}
      {!!report?.qualitative.length && <details className="rounded-xl border border-border p-5">
        <summary className="cursor-pointer font-semibold">Related research · Qualitative only</summary>
        <p className="mt-2 text-sm text-foreground/70">From the same morning edition. These cases do not imply price targets or odds.</p>
        {report.qualitative.map(t => <div key={t.ticker} className="mt-4 space-y-2 border-t border-border pt-3 text-sm">
          <h3 className="font-mono font-semibold">{t.ticker}</h3><p><strong>Bull:</strong> {t.commentary.bullCase}</p><p><strong>Bear:</strong> {t.commentary.bearCase}</p>
          {t.sources.map(e => <a key={e.id} href={e.url} target="_blank" rel="noopener noreferrer" className="block text-xs underline">{e.title}</a>)}
        </div>)}
      </details>}
    </section>
    <ScenarioCalculator />
  </main>
}
