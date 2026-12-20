"use client"

import Link from "next/link"
import {
  METRICS_SOURCE,
  SCOUT_STALE_NOTE,
  formatPct,
  formatSubScore,
  formatUsd,
  type RocketScoutView,
} from "@/lib/metrics-view"
import { MetricsFooter } from "./metrics-footer"

export function RocketScout({
  status,
  view,
}: {
  status: "ok" | "empty" | "unavailable" | "invalid"
  view?: RocketScoutView
}) {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Member products" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link href="/dashboard/morning-edition" className="text-foreground/75 underline-offset-4 hover:text-primary hover:underline">The Daily</Link>
        <Link href="/dashboard/peg-board" className="text-primary underline underline-offset-4">Blue-Chip PEG Board</Link>
      </nav>
      <header className="space-y-3 border-b border-border pb-5">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">White80 Pro</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Rocket Scout</h1>
        {view && (
          <>
            <p className="text-sm text-foreground/70">{view.subtitle}</p>
            <p className="text-sm text-foreground/70">
              As of <time dateTime={view.asOf}>{view.asOfLabel}</time>
            </p>
          </>
        )}
        <p className="text-sm text-foreground/70">Data source: {METRICS_SOURCE}</p>
        <p className="text-sm font-medium">Not investment advice.</p>
      </header>

      {status !== "ok" && (
        <p className="rounded-xl border border-border p-5 text-sm text-foreground/75" role="status">
          {status === "empty" && "No Rocket Scout snapshot has been published yet."}
          {status === "unavailable" && "The saved Rocket Scout is temporarily unavailable."}
          {status === "invalid" && "The saved Rocket Scout could not be read."}
        </p>
      )}

      {view && (
        <>
          {view.stale && (
            <p className="rounded-xl border border-border bg-card p-4 text-sm leading-relaxed" role="status">{SCOUT_STALE_NOTE}</p>
          )}
          <section className="space-y-3">
            <h2 className="text-2xl font-semibold">{view.boardTitle}</h2>
            <p className="break-words text-sm leading-relaxed text-foreground/80">{view.context}</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold">State legend</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {view.states.map((item) => (
                <li key={item.state} className="rounded-lg border border-border px-3 py-2 text-sm">
                  <span className="font-mono text-xs text-primary">{item.state}</span>
                  <span className="text-foreground/75"> {item.meaning}</span>
                </li>
              ))}
            </ul>
          </section>
          {view.quality.length > 0 && (
            <section className="rounded-xl border border-border p-4">
              <h2 className="text-lg font-semibold">Data quality</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-foreground/75">
                {view.quality.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <p className="mt-2 text-sm text-foreground/70">A missing sub-score is shown as n/a. It is not treated as zero.</p>
            </section>
          )}
          <ol className="space-y-4">
            {view.rows.map((row) => (
              <li key={row.ticker} className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-mono text-2xl">{row.rank}. {row.ticker}</h3>
                  <p className="font-mono text-sm">{formatUsd(row.price)}</p>
                </div>
                <p className="mt-1 text-sm text-foreground/75">{row.layer} · {row.state}</p>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  <div><dt className="text-xs text-foreground/60">Score</dt><dd className="font-mono text-lg">{row.score}</dd></div>
                  <div><dt className="text-xs text-foreground/60">Velocity</dt><dd className="font-mono text-lg">{row.velocity}</dd></div>
                  <div><dt className="text-xs text-foreground/60">3-month change</dt><dd className="font-mono text-lg">{formatPct(row.change3m, 1)}</dd></div>
                </dl>
                <div className="mt-4 space-y-3 break-words text-sm leading-relaxed">
                  <p>{row.summary}</p>
                  <p><span className="font-semibold">Catalysts. </span>{row.catalysts}</p>
                  <p><span className="font-semibold">Risk. </span>{row.risk}</p>
                </div>
                <h4 className="mt-4 text-sm font-semibold">Sub-scores</h4>
                <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {row.subScores.map((score) => (
                    <div key={score.key} className="rounded-lg border border-border px-2 py-2">
                      <dt className="text-[11px] text-foreground/60">{score.label}</dt>
                      <dd className="font-mono text-base">{formatSubScore(score.score)}</dd>
                      {score.score == null && <dd className="text-[11px] leading-snug text-foreground/60">{score.note}</dd>}
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ol>
        </>
      )}
      <MetricsFooter />
    </main>
  )
}
