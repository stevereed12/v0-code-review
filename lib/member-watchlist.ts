import type { ResearchEdition } from "@/lib/research-edition"

export const WATCHLIST_LIMIT = 30
export const validSymbol = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Z](?:[A-Z0-9]|[.-](?=[A-Z0-9])){0,9}$/.test(value)

export type Coverage = {
  date: string
  kind: "Issuer case" | "Watchlist signal" | "Filing analysis"
  summary: string
  watch?: string
  source: { source: string; url: string; title: string }
}

export type History = Record<string, Coverage[]>

// Compare independent editions, never two appearances in the same issue.
// The caller supplies only validated, member-visible research. Keep the client payload small.
export function buildHistory(editions: ResearchEdition[]): History {
  const history: History = {}
  for (const { sessionDate: date, research } of [...editions].sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))) {
    const add = (ticker: string, note: Omit<Coverage, "date">) => {
      if (!validSymbol(ticker)) return
      const entries = history[ticker] ??= []
      if (entries.length < 2 && entries[0]?.date !== date) {
        const { source, url, title } = note.source
        entries.push({ ...note, date, source: { source, url, title } })
      }
    }
    for (const card of research.cards) {
      add(card.ticker, {
        kind: "Issuer case", summary: card.why, watch: card.invalidation, source: card.sources[0],
      })
    }
    for (const signal of research.brief?.flagship?.signals ?? []) {
      add(signal.ticker, {
        kind: "Watchlist signal", summary: signal.setup, watch: signal.trigger, source: signal.sources[0],
      })
    }
    for (const analysis of research.brief?.secAnalysis ?? []) {
      const filing = research.filings.find((row) => row.url === analysis.url)
      if (filing) add(filing.ticker, {
        kind: "Filing analysis", summary: analysis.whatChanged, watch: analysis.whatToWatch, source: filing,
      })
    }
  }
  return history
}
