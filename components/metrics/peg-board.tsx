"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  PEG_METHOD,
  PEG_SORT_KEYS,
  STALE_TARGET_CAVEAT,
  energyBookRows,
  filterPegRows,
  formatMultiple,
  formatPeg,
  formatPct,
  formatUsd,
  sortPegRows,
  type PegBoardView,
  type PegRowView,
  type PegSortKey,
} from "@/lib/metrics-view"
import { MetricsFooter } from "./metrics-footer"

const sortLabels: Record<PegSortKey, string> = {
  ticker: "Ticker",
  sector: "Sector",
  price: "Price",
  upsidePct: "Upside",
  forwardPe: "Fwd P/E",
  epsGrowth2y: "2y EPS growth",
  peg: "PEG",
  pctBelow52wHigh: "Below 52w high",
  nextEarningsDate: "Next earnings",
}

export function PegBoard({
  status,
  view,
}: {
  status: "ok" | "empty" | "unavailable" | "invalid"
  view?: PegBoardView
}) {
  const [buyListOnly, setBuyListOnly] = useState(false)
  const [sector, setSector] = useState("")
  const [query, setQuery] = useState("")
  const [sortKey, setSortKey] = useState<PegSortKey | "board">("board")
  const [direction, setDirection] = useState<"asc" | "desc">("asc")

  const sectors = useMemo(() => {
    const values = new Set((view?.rows ?? []).map((row) => row.sector))
    return [...values].sort((a, b) => a.localeCompare(b))
  }, [view])

  const visible = useMemo(() => {
    if (!view) return []
    return sortPegRows(filterPegRows(view.rows, { buyListOnly, sector, query }), sortKey, direction)
  }, [view, buyListOnly, sector, query, sortKey, direction])

  function toggleSort(next: PegSortKey) {
    if (sortKey === next) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"))
      return
    }
    setSortKey(next)
    setDirection(next === "ticker" || next === "sector" || next === "nextEarningsDate" ? "asc" : "desc")
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Member products" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link href="/dashboard/morning-edition" className="text-foreground/75 underline-offset-4 hover:text-primary hover:underline">The Daily</Link>
        <Link href="/dashboard/rocket-scout" className="text-primary underline underline-offset-4">Rocket Scout</Link>
      </nav>
      <header className="space-y-3 border-b border-border pb-5">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">White80 Pro</p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Blue-Chip PEG Board</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-foreground/75">
          A screen of large-cap names by forward valuation and two-year earnings growth. The Buy list is a screen, not a recommendation.
        </p>
        {view && (
          <p className="text-sm text-foreground/70">
            As of <time dateTime={view.asOf}>{view.asOfLabel}</time>
            {" · "}Prices dated <time dateTime={view.priceDate}>{view.priceDate}</time>
            {" · "}{view.buyCount} names on the Buy list of {view.rowCount}
          </p>
        )}
        <p className="text-sm text-foreground/70">Data source: Yahoo Finance and public sources, delayed.</p>
        <p className="text-sm font-medium">Not investment advice.</p>
      </header>

      {status !== "ok" && (
        <p className="rounded-xl border border-border p-5 text-sm text-foreground/75" role="status">
          {status === "empty" && "No PEG Board snapshot has been published yet."}
          {status === "unavailable" && "The saved PEG Board is temporarily unavailable."}
          {status === "invalid" && "The saved PEG Board could not be read."}
        </p>
      )}

      {view && (
        <>
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h2 className="text-lg font-semibold">How this board is built</h2>
            <p className="mt-2 text-sm leading-relaxed text-foreground/80">{PEG_METHOD}</p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/70">
              Forward P/E uses the next fiscal year. Two-year EPS growth runs from the last reported fiscal year to that next year. A PEG is omitted when earnings are shrinking, negative, or growing by 2% or less. Cyclical names can look cheap at peak earnings. A low base flatters the PEG. A one-off year means the current fiscal year includes a gain or charge that distorts the window. The 40%+ flag means upside to the Street mean target is at least 40%.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground/80">{STALE_TARGET_CAVEAT}</p>
          </section>

          <EnergyBook rows={view.rows} />

          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Filter the PEG Board">
            <label className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={buyListOnly}
                onChange={(event) => setBuyListOnly(event.target.checked)}
              />
              Buy list only
            </label>
            <label className="flex flex-col gap-1 text-xs text-foreground/70">
              Sector
              <select
                value={sector}
                onChange={(event) => setSector(event.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">All sectors</option>
                {sectors.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs text-foreground/70">
              Ticker or name
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-foreground/70 md:hidden">
              Sort
              <select
                value={`${sortKey}:${direction}`}
                onChange={(event) => {
                  const [key, dir] = event.target.value.split(":")
                  setSortKey(key as PegSortKey | "board")
                  setDirection(dir === "desc" ? "desc" : "asc")
                }}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="board:asc">Board order</option>
                {PEG_SORT_KEYS.flatMap((key) => [
                  <option key={`${key}:desc`} value={`${key}:desc`}>{sortLabels[key]} high to low</option>,
                  <option key={`${key}:asc`} value={`${key}:asc`}>{sortLabels[key]} low to high</option>,
                ])}
              </select>
            </label>
          </form>
          <p className="text-sm text-foreground/70">Showing {visible.length} of {view.rowCount}</p>

          <div className="space-y-3 md:hidden">
            {visible.map((row) => <PegCard key={row.ticker} row={row} />)}
            {visible.length === 0 && <p className="rounded-xl border border-border p-4 text-sm">No names match this filter.</p>}
          </div>

          <div className="hidden md:block overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[68rem] border-collapse text-left text-sm">
              <caption className="sr-only">Blue-Chip PEG Board</caption>
              <thead className="bg-card text-xs text-foreground/70">
                <tr>
                  {PEG_SORT_KEYS.map((key) => (
                    <th key={key} scope="col" aria-sort={sortKey === key ? (direction === "asc" ? "ascending" : "descending") : "none"} className={key === "ticker" ? "sticky left-0 bg-card px-3 py-2" : "px-3 py-2"}>
                      <button type="button" className="font-medium underline-offset-4 hover:underline" onClick={() => toggleSort(key)}>
                        {sortLabels[key]}{sortKey === key ? (direction === "asc" ? " ↑" : " ↓") : ""}
                      </button>
                    </th>
                  ))}
                  <th scope="col" className="px-3 py-2 font-medium">Flags</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.ticker} className="border-t border-border align-top">
                    <th scope="row" className="sticky left-0 bg-background px-3 py-2 font-mono">{row.ticker}</th>
                    <td className="px-3 py-2">{row.sector}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono">{formatUsd(row.price)}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono">{formatPct(row.upsidePct)}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono">{formatMultiple(row.forwardPe)}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono">{formatPct(row.epsGrowth2y)}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono">{formatPeg(row.peg)}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono">{formatPct(row.pctBelow52wHigh)}</td>
                    <td className="whitespace-nowrap px-3 py-2">{row.nextEarningsDate ? <time dateTime={row.nextEarningsDate}>{row.nextEarningsDate}</time> : "n/a"}</td>
                    <td className="px-3 py-2"><FlagList row={row} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visible.length === 0 && <p className="p-4 text-sm">No names match this filter.</p>}
          </div>
        </>
      )}
      <MetricsFooter />
    </main>
  )
}

function EnergyBook({ rows }: { rows: PegRowView[] }) {
  const names = energyBookRows(rows)
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-2xl font-semibold">Energy Book</h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-foreground/70">
          VRT, BE, TLN, PWR, CCJ, and OKLO. OKLO is speculative. Names outside the screened universe can meet the Buy-list math and still stay off the Buy list.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {names.map(({ ticker, speculative, row }) => (
          <li key={ticker} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-mono text-xl">{ticker}</h3>
              {speculative && <span className="rounded border border-primary/40 px-2 py-0.5 text-xs font-medium text-primary">Speculative</span>}
            </div>
            {row ? (
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-xs text-foreground/60">Price</dt><dd className="font-mono">{formatUsd(row.price)}</dd></div>
                <div><dt className="text-xs text-foreground/60">Upside</dt><dd className="font-mono">{formatPct(row.upsidePct)}</dd></div>
                <div><dt className="text-xs text-foreground/60">PEG</dt><dd className="font-mono">{formatPeg(row.peg)}</dd></div>
                <div><dt className="text-xs text-foreground/60">Fwd P/E</dt><dd className="font-mono">{formatMultiple(row.forwardPe)}</dd></div>
              </dl>
            ) : <p className="mt-3 text-sm text-foreground/70">Not in this snapshot.</p>}
            {row && <div className="mt-3"><FlagList row={row} /></div>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function PegCard({ row }: { row: PegRowView }) {
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-mono text-xl">{row.ticker}</h3>
          <p className="text-sm text-foreground/75">{row.name}</p>
          <p className="text-xs text-foreground/60">{row.sector}</p>
        </div>
        <p className="font-mono text-sm">{formatUsd(row.price)}</p>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        <div><dt className="text-xs text-foreground/60">Upside</dt><dd className="font-mono">{formatPct(row.upsidePct)}</dd></div>
        <div><dt className="text-xs text-foreground/60">Fwd P/E</dt><dd className="font-mono">{formatMultiple(row.forwardPe)}</dd></div>
        <div><dt className="text-xs text-foreground/60">2y EPS growth</dt><dd className="font-mono">{formatPct(row.epsGrowth2y)}</dd></div>
        <div><dt className="text-xs text-foreground/60">PEG</dt><dd className="font-mono">{formatPeg(row.peg)}</dd></div>
        <div><dt className="text-xs text-foreground/60">Below 52w high</dt><dd className="font-mono">{formatPct(row.pctBelow52wHigh)}</dd></div>
        <div><dt className="text-xs text-foreground/60">Next earnings</dt><dd>{row.nextEarningsDate ? <time dateTime={row.nextEarningsDate}>{row.nextEarningsDate}</time> : "n/a"}</dd></div>
      </dl>
      <div className="mt-3"><FlagList row={row} /></div>
    </article>
  )
}

function FlagList({ row }: { row: PegRowView }) {
  const flags = [
    row.onBuyList ? "Buy list" : null,
    row.over40 ? "40%+" : null,
    row.cyclical ? "Cyclical" : null,
    row.lowBase ? "Low base" : null,
    row.oneOff ? "One-off" : null,
    row.staleTarget ? "Stale target" : null,
    row.ticker === "OKLO" ? "Speculative" : null,
  ].filter((flag): flag is string => Boolean(flag))
  if (flags.length === 0) return <p className="text-xs text-foreground/50">No flags</p>
  return (
    <ul className="flex flex-wrap gap-1.5">
      {flags.map((flag) => (
        <li key={flag} className={`rounded border px-1.5 py-0.5 text-[11px] ${flag === "Stale target" ? "border-destructive/50 text-destructive" : "border-border text-foreground/80"}`}>{flag}</li>
      ))}
    </ul>
  )
}
