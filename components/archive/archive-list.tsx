"use client"

import { useState } from "react"
import Link from "next/link"
import { Search, X } from "lucide-react"
import { readArchive, type ArchiveEntry } from "@/lib/archive-data"
import { BookmarkButton, useSavedDates } from "./bookmarks"

const format = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", dateStyle: "long" })
const showDate = (date: string) => format.format(new Date(date + "T12:00:00Z"))

function matches(item: ArchiveEntry, query: string) {
  const value = query.trim().toLowerCase()
  if (!value) return true
  if (value.startsWith("$")) return item.tickers.includes(value.slice(1).toUpperCase())
  const index = [item.date, showDate(item.date), item.title, item.summary, item.topics, ...item.tickers].join(" ").toLowerCase()
  return value.split(/\s+/).every(term => index.includes(term))
}

export function ArchiveList({ initial, initialQuery, savedOnly }: {
  initial: Awaited<ReturnType<typeof readArchive>>
  initialQuery: string
  savedOnly: boolean
}) {
  const { userId } = initial
  const { ready, blocked, saved } = useSavedDates(userId)
  const [items, setItems] = useState(initial.entries)
  const [before, setBefore] = useState(initial.before)
  const [query, setQuery] = useState(initialQuery)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function more() {
    if (!before || busy) return
    setBusy(true)
    setFailed(false)
    try {
      const page = await readArchive(before, savedOnly)
      if (page.userId !== userId) { window.location.reload(); return }
      if (page.unavailable) { setFailed(true); return }
      setItems(current => current.concat(page.entries))
      setBefore(page.before)
    } catch { setFailed(true) }
    finally { setBusy(false) }
  }

  if (savedOnly && !ready) return <p role="status">Loading saved briefs…</p>
  if (savedOnly && blocked) return <p role="alert">Enable site storage to see your bookmarks in this browser.</p>
  if (savedOnly && !saved.size) return (
    <section className="space-y-2 rounded-xl border border-border bg-card p-6">
      <h2 className="text-xl font-semibold">No bookmarks yet</h2>
      <p className="text-foreground/80">Save a brief from The Daily or use the bookmark beside an archived edition.</p>
      <Link href="/dashboard/archive" className="inline-block py-2 font-medium text-primary underline">Browse all briefs</Link>
    </section>
  )

  const visible = items.filter(item => (!savedOnly || saved.has(item.date)) && matches(item, query))
  const hasMore = before && (!savedOnly || [...saved].some(date => date < before))
  return (
    <>
      <label className="flex min-h-14 items-center gap-3 rounded-xl border border-foreground/25 bg-card px-4 focus-within:border-primary">
        <Search className="size-5 shrink-0 text-foreground/75" aria-hidden="true" />
        <input value={query} onChange={e => setQuery(e.target.value)} maxLength={120} type="text" inputMode="search"
          aria-label="Search by ticker, date, headline or summary" placeholder="Search by ticker, date or topic"
          className="min-w-0 flex-1 bg-transparent py-3 text-base placeholder:text-foreground/70 focus-visible:outline-none" />
        {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="grid size-11 place-items-center hover:text-primary"><X className="size-5" /></button>}
      </label>
      <p role="status" className="text-sm text-foreground/80">
        {visible.length ? `${visible.length} ${visible.length === 1 ? "edition" : "editions"}` :
          query.trim() ? "No matches. Try a different ticker, date or topic." :
            savedOnly ? "No saved editions in this range." : "No editions available in this range."}
        {hasMore && " Load earlier briefs to include them in this search."}
      </p>
      {visible.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
          {visible.map(item => (
            <li key={item.date} className="flex items-start gap-3 p-4 sm:gap-6 sm:p-6">
              <Link prefetch={false} href={"/dashboard/morning-edition?date=" + item.date}
                className="group min-w-0 flex-1 space-y-2 [overflow-wrap:anywhere]">
                <time dateTime={item.date} className="font-mono text-sm uppercase tracking-wide text-foreground/75">{showDate(item.date)}</time>
                <h2 className="text-xl font-semibold leading-snug tracking-tight group-hover:text-primary">{item.title}</h2>
                {item.summary && <p className="line-clamp-2 text-base leading-relaxed text-foreground/80">{item.summary}</p>}
                {item.tickers.length > 0 && <p className="font-mono text-sm leading-relaxed text-primary">{item.tickers.join(" · ")}</p>}
              </Link>
              <BookmarkButton userId={userId} date={item.date} compact />
            </li>
          ))}
        </ul>
      )}
      {failed && <p role="alert" className="text-amber-200">Couldn’t load earlier editions. Please try again.</p>}
      {hasMore && (
        <button type="button" disabled={busy} onClick={more}
          className="min-h-11 rounded-lg border border-foreground/35 px-5 py-3 font-medium hover:border-primary hover:text-primary disabled:opacity-70">
          {busy ? "Loading…" : "Load earlier briefs"}
        </button>
      )}
    </>
  )
}
