"use client"

import Link from "next/link"
import { useEffect, useState, type FormEvent } from "react"
import { WATCHLIST_LIMIT, validSymbol, type Coverage, type History } from "@/lib/member-watchlist"

const dateLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" })
function DateStamp({ date }: { date: string }) {
  return <time dateTime={date}>{dateLabel.format(new Date(date + "T12:00:00Z"))}</time>
}

function changes(latest: Coverage, prior: Coverage) {
  if (latest.kind !== prior.kind) return "Coverage shifted from " + prior.kind.toLowerCase() + " to " + latest.kind.toLowerCase() + "."
  const summary = latest.summary !== prior.summary
  const watch = latest.watch !== prior.watch
  if (summary && watch) return "Both the summary and the watch point changed."
  if (summary) return "The summary changed."
  if (watch) return "The watch point changed."
  return "The summary and watch point are unchanged."
}

function Note({ note, previous = false }: { note: Coverage; previous?: boolean }) {
  return (
    <section className="min-w-0 space-y-3 [overflow-wrap:anywhere]">
      <h3 className="font-mono text-sm text-foreground/80">
        {previous ? "Prior" : "Latest"} · <DateStamp date={note.date} /> · {note.kind}
      </h3>
      <p className="leading-relaxed">{note.summary}</p>
      {note.watch && <p className="text-sm leading-relaxed text-foreground/80">
        <strong className="text-foreground">{note.kind === "Issuer case" ? "What would change the case" : "What to watch"}</strong>
        {" · "}{note.watch}
      </p>}
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-primary">
        <Link prefetch={false} href={"/dashboard/morning-edition?date=" + note.date} className="underline underline-offset-4">
          Read brief
        </Link>
        <a href={note.source.url} target="_blank" rel="noopener noreferrer" title={note.source.title}
          className="underline underline-offset-4">Source · {note.source.source}</a>
      </div>
    </section>
  )
}

type Props = { memberId: string; history: History; firstDate?: string; lastDate?: string }

export function Watchlist({ memberId, history, firstDate, lastDate }: Props) {
  const storageKey = "white80.watchlist.v1." + memberId
  const [pins, setPins] = useState<string[] | null>(null)
  const [input, setInput] = useState("")
  const [notice, setNotice] = useState("")
  const [temporary, setTemporary] = useState(false)
  useEffect(() => {
    const read = () => {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]")
        const list = Array.isArray(saved) ? Array.from(new Set(saved.filter(validSymbol))) : []
        setPins(list.slice(0, WATCHLIST_LIMIT))
      } catch {
        setTemporary(true)
        setPins([])
      }
    }
    read()
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) read()
    }
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  }, [storageKey])

  function update(list: string[]) {
    setPins(list)
    try {
      localStorage.setItem(storageKey, JSON.stringify(list))
      setTemporary(false)
    } catch {
      setTemporary(true)
    }
  }

  function pin(value: string) {
    if (!pins) return
    const symbol = value.trim().toUpperCase().replace(/^\$/, "")
    if (!validSymbol(symbol)) return setNotice("Enter one ticker symbol, such as NVDA or BRK.B.")
    if (pins.includes(symbol)) return setNotice(symbol + " is already pinned.")
    if (pins.length >= WATCHLIST_LIMIT) return setNotice("Remove a ticker before adding another. You can pin up to " + WATCHLIST_LIMIT + ".")
    update([symbol, ...pins])
    setNotice(symbol + " pinned.")
    setInput("")
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    pin(input)
  }

  const covered = Object.keys(history).sort((a, b) => history[b][0].date.localeCompare(history[a][0].date) || a.localeCompare(b))
  const available = covered.filter((s) => !pins?.includes(s))
  return (
    <div className="mt-7 space-y-6">
      <div>
        <form onSubmit={submit} className="flex flex-wrap gap-2">
          <label htmlFor="watch-symbol" className="sr-only">Ticker symbol</label>
          <input id="watch-symbol" autoComplete="off" spellCheck={false} autoCapitalize="characters" value={input}
            onChange={(event) => { setInput(event.target.value); setNotice("") }}
            placeholder="Ticker symbol" list="recent-symbols" maxLength={16}
            className="min-w-0 flex-[1_1_9rem] rounded-lg border border-foreground/30 bg-card px-4 py-3 font-mono text-base uppercase placeholder:normal-case placeholder:text-foreground/65" />
          <datalist id="recent-symbols">{available.map((s) => <option key={s} value={s} />)}</datalist>
          <button disabled={!pins} className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60">
            Pin ticker
          </button>
        </form>
        <div role="status" className="mt-2 text-sm text-foreground/80">{notice}</div>
        {temporary && <p role="alert" className="mt-2 text-sm text-amber-200">Browser storage is unavailable. Changes may be lost on reload.</p>}
        {pins && available.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-foreground/80">Recently covered</span>
            {available.slice(0, 6).map((s) => <button type="button" key={s} onClick={() => pin(s)}
              aria-label={"Pin " + s} className="min-h-11 rounded-lg border border-foreground/25 px-3 font-mono text-sm text-primary hover:bg-primary/10">
              + {s}
            </button>)}
          </div>
        )}
      </div>
      {firstDate && lastDate ? <p className="text-sm text-foreground/75">
        Issuer cases, watchlist signals and filing analysis from <DateStamp date={firstDate} /> through <DateStamp date={lastDate} />.
      </p> : <p className="text-sm text-foreground/75">No editions are available to compare right now. You can still manage your pins.</p>}
      {pins === null ? <p role="status">Loading pins…</p> : pins.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Start your watchlist</h2>
          <p className="mt-2 text-foreground/80">Choose a recent ticker or enter your own. Coverage appears as new briefs are published.</p>
        </div>
      ) : pins.map((symbol) => {
        const [latest, prior] = history[symbol] ?? []
        return (
          <article key={symbol} className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-2xl text-primary">{symbol}</h2>
              <button type="button" aria-label={"Unpin " + symbol} className="min-h-11 rounded-md px-2 text-sm font-semibold text-foreground/80 hover:text-foreground"
                onClick={() => { update(pins.filter((s) => s !== symbol)); setNotice(symbol + " removed.") }}>Unpin</button>
            </header>
            {latest ? <Note note={latest} /> : <p className="text-foreground/80">No issuer note found in the available editions.</p>}
            {prior && (
              <details className="border-t border-border pt-4">
                <summary className="cursor-pointer font-semibold">
                  What changed? <span className="text-sm font-normal text-foreground/75">Compare with <DateStamp date={prior.date} /></span>
                </summary>
                <div className="mt-4 space-y-4 border-l-2 border-primary/40 pl-4">
                  <p className="text-sm text-foreground/80">{changes(latest, prior)}</p>
                  <Note note={prior} previous />
                </div>
              </details>
            )}
            <Link href={"/dashboard/archive?q=" + encodeURIComponent(symbol)} prefetch={false}
              className="inline-block text-sm font-semibold underline underline-offset-4">Search all briefs for {symbol}</Link>
          </article>
        )
      })}
    </div>
  )
}
