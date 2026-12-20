"use server"

import { requireMorningMember } from "@/lib/morning-edition-data"
import { morningEditionSchema } from "@/lib/morning-edition"
import { researchEditionSchema } from "@/lib/research-edition"
import { parseSession } from "@/lib/rocket-board"

export type ArchiveEntry = {
  date: string
  title: string
  summary: string
  tickers: string[]
  topics: string
}

const batchSize = 24

// Only list dates The Daily can render. Never send the full edition payload to the index.
function summarize(date: string, content: unknown): ArchiveEntry | null {
  if (process.env.WHITE80_UNIFIED_MEMBER_HOME === "1") {
    const parsed = researchEditionSchema.safeParse(content)
    if (!parsed.success || parsed.data.sessionDate !== date) return null
    const { stories, brief, cards, filings } = parsed.data.research
    const lead = brief?.executive ?? stories[0]
    const flagship = brief?.flagship
    const headlines = [
      ...stories, ...brief?.market ?? [], ...brief?.outlook ?? [],
      ...flagship?.catalysts ?? [], ...flagship?.rotation ?? [],
    ]
    const tickers = [
      ...cards.map(row => row.ticker),
      ...(flagship?.signals ?? []).map(row => row.ticker),
      ...(brief?.quant ?? []).map(row => row.symbol),
      ...filings.map(row => row.ticker),
    ]
    return {
      date,
      title: lead?.title ?? filings[0]?.title ?? "The Daily",
      summary: lead?.summary ?? cards[0]?.why ?? "",
      tickers: [...new Set(tickers)],
      topics: [...headlines.map(row => row.title), ...filings.map(row => row.title)].join(" "),
    }
  }
  const parsed = morningEditionSchema.safeParse(content)
  if (!parsed.success || parsed.data.sessionDate !== date) return null
  const { brief, signals } = parsed.data
  return {
    date,
    title: brief.catalysts[0]?.title || "The Daily",
    summary: brief.verdict.summary,
    tickers: [...new Set(signals.map(row => row.ticker))],
    topics: brief.catalysts.map(row => row.title).join(" "),
  }
}

export async function readArchive(before?: string, savedOnly = false) {
  const { admin, userId } = await requireMorningMember(savedOnly ? "/dashboard/archive?saved=1" : "/dashboard/archive")
  const unavailable = { userId, entries: [] as ArchiveEntry[], before: null, unavailable: true }
  if (before !== undefined && (!before || parseSession(before) !== before)) return unavailable

  try {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
    let query = admin.from("white80_morning_editions").select("session_date,content").lte("session_date", today)
    if (before) query = query.lt("session_date", before)
    const { data, error } = await query.order("session_date", { ascending: false }).limit(batchSize + 1)
    if (error || !data) return unavailable
    const entries: ArchiveEntry[] = []
    for (const row of data.slice(0, batchSize)) {
      const item = summarize(row.session_date, row.content)
      if (item) entries.push(item)
    }
    const cursor: string | null = data.length > batchSize ? data[batchSize - 1].session_date : null
    return { userId, entries, before: cursor, unavailable: false }
  } catch {
    return unavailable
  }
}
