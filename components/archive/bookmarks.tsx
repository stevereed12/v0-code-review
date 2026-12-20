"use client"

import { useState, useSyncExternalStore } from "react"
import { Bookmark } from "lucide-react"

const changed = "white80-bookmarks"
const key = (userId: string) => "white80:briefs:v1:" + userId

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh)
  window.addEventListener(changed, refresh)
  return () => {
    window.removeEventListener("storage", refresh)
    window.removeEventListener(changed, refresh)
  }
}

function read(userId: string) {
  try { return localStorage.getItem(key(userId)) ?? "[]" }
  catch { return null }
}

function dates(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(item => typeof item === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item)) : []
  } catch { return [] }
}

export function useSavedDates(userId: string) {
  const raw = useSyncExternalStore(subscribe, () => read(userId), () => undefined)
  return { ready: raw !== undefined, blocked: raw === null, saved: new Set(dates(raw)) }
}

export function BookmarkButton({ userId, date, compact = false }: { userId: string; date: string; compact?: boolean }) {
  const { saved, ready } = useSavedDates(userId)
  const active = saved.has(date)
  const [failed, setFailed] = useState(false)

  function toggle() {
    try {
      // Store only session dates, scoped to the signed-in user on this browser.
      const raw = read(userId)
      if (raw === null) throw Error()
      const next = new Set(dates(raw))
      if (next.has(date)) next.delete(date)
      else next.add(date)
      localStorage.setItem(key(userId), JSON.stringify(Array.from(next)))
      window.dispatchEvent(new Event(changed))
      setFailed(false)
    } catch { setFailed(true) }
  }

  const label = active ? "Remove saved brief" : "Save brief"
  return (
    <div className={compact ? "shrink-0" : "mt-3"}>
      <button type="button" disabled={!ready} onClick={toggle} aria-pressed={active}
        aria-label={label + " for " + date + " on this browser"}
        title={label + " on this browser"}
        className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border text-sm font-medium hover:border-primary/60 hover:text-primary ${compact ? "" : "px-3"} ${active ? "text-primary" : "text-foreground"}`}>
        <Bookmark aria-hidden="true" className={`size-5 ${active ? "fill-current" : ""}`} />
        {!compact && (active ? "Saved on this browser" : "Save brief")}
      </button>
      {failed && <p role="alert" className="mt-2 max-w-28 text-sm text-amber-200">Browser storage is unavailable.</p>}
    </div>
  )
}
