export const METRIC_KEYS = ["peg_board", "rocket_scout"] as const
export type MetricKey = (typeof METRIC_KEYS)[number]

export const ENERGY_BOOK = ["VRT", "BE", "TLN", "PWR", "CCJ", "OKLO"] as const
export const SPECULATIVE_ENERGY = new Set<string>(["OKLO"])

export const PEG_METHOD =
  "PEG is the forward P/E divided by 2-year EPS growth. The Buy list is PEG at or below 1.2 and at least 25% upside to the Street mean target."
export const STALE_TARGET_CAVEAT =
  "Street targets above the 52-week high may be stale. Those rows are flagged."
export const SCOUT_STALE_NOTE =
  "This board is older than 8 days. A newer Scout has not been published."
export const METRICS_DISCLAIMER =
  "Not investment advice. White 80 is for informational purposes only and is not financial advice. Nothing on this page is a recommendation to buy, sell, or hold any security. Content is not personalized to your financial situation. Trading and investing involve risk, including the loss of principal."
export const METRICS_SOURCE = "Yahoo Finance and public sources, delayed."

export const PEG_SORT_KEYS = [
  "ticker",
  "sector",
  "price",
  "upsidePct",
  "forwardPe",
  "epsGrowth2y",
  "peg",
  "pctBelow52wHigh",
  "nextEarningsDate",
] as const
export type PegSortKey = (typeof PEG_SORT_KEYS)[number]

export interface PegRowView {
  ticker: string
  name: string
  sector: string
  price: number
  upsidePct: number
  forwardPe: number | null
  epsGrowth2y: number | null
  peg: number | null
  pctBelow52wHigh: number
  nextEarningsDate: string | null
  onBuyList: boolean
  over40: boolean
  cyclical: boolean | null
  lowBase: boolean | null
  oneOff: boolean | null
  staleTarget: boolean
  energyBook: boolean
  order: number
}

export interface PegBoardView {
  asOf: string
  asOfLabel: string
  priceDate: string
  buyCount: number
  rowCount: number
  rows: PegRowView[]
}

export interface SubScoreView {
  key: string
  label: string
  score: number | null
  note: string
}

export interface ScoutRowView {
  rank: number
  ticker: string
  layer: string
  state: string
  score: number
  velocity: string
  price: number
  change3m: number
  summary: string
  catalysts: string
  risk: string
  subScores: SubScoreView[]
}

export interface ScoutHistoryRow {
  rank: number
  ticker: string
  state: string
  score: number
  velocity: number
}

export interface RocketScoutView {
  asOf: string
  asOfLabel: string
  stale: boolean
  title: string
  subtitle: string
  boardTitle: string
  context: string
  states: { state: string; meaning: string }[]
  quality: string[]
  rows: ScoutRowView[]
}

const EIGHT_DAYS_MS = 8 * 24 * 60 * 60 * 1000

export function metricsEnabled(env?: { WHITE80_METRICS_ENABLED?: string }): boolean {
  const flag = env ? env.WHITE80_METRICS_ENABLED : process.env.WHITE80_METRICS_ENABLED
  return flag === "true"
}

export function scoutIsStale(asOfIso: string, now: Date): boolean {
  const at = Date.parse(asOfIso)
  if (!Number.isFinite(at)) return true
  return now.getTime() - at > EIGHT_DAYS_MS
}

export function formatAsOf(iso: string): string {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return iso
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
  return `${formatted} PT`
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatPct(value: number | null, digits = 2): string {
  if (value == null || !Number.isFinite(value)) return "n/a"
  const sign = value > 0 ? "+" : ""
  return `${sign}${value.toFixed(digits)}%`
}

export function formatMultiple(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "n/a"
  return value.toFixed(2)
}

export function formatPeg(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "n/a"
  return value.toFixed(3)
}

export function formatSubScore(score: number | null): string {
  if (score == null || !Number.isFinite(score)) return "n/a"
  return String(Math.round(score))
}

export function formatVelocity(arrow: string, value: number): string {
  const text = Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10)
  return `${arrow} ${text}`
}

export function energyBookRows(rows: PegRowView[]): { ticker: string; speculative: boolean; row: PegRowView | null }[] {
  const byTicker = new Map(rows.map((row) => [row.ticker, row]))
  return ENERGY_BOOK.map((symbol) => ({
    ticker: symbol,
    speculative: SPECULATIVE_ENERGY.has(symbol),
    row: byTicker.get(symbol) ?? null,
  }))
}

export function localMetricsSeedAllowed(raw: string): boolean {
  try {
    const url = new URL(raw)
    const host = url.hostname.toLowerCase()
    return url.protocol === "http:" && (host === "localhost" || host === "127.0.0.1" || host === "::1")
  } catch {
    return false
  }
}

export interface PegFilter {
  buyListOnly: boolean
  sector: string
  query: string
}

export function filterPegRows(rows: PegRowView[], filter: PegFilter): PegRowView[] {
  const query = filter.query.trim().toLowerCase()
  return rows.filter((row) => {
    if (filter.buyListOnly && !row.onBuyList) return false
    if (filter.sector && row.sector !== filter.sector) return false
    if (!query) return true
    return row.ticker.toLowerCase().includes(query) || row.name.toLowerCase().includes(query)
  })
}

function compareNullable(a: number | string | null, b: number | string | null, direction: 1 | -1): number {
  const aMissing = a == null || a === ""
  const bMissing = b == null || b === ""
  if (aMissing && bMissing) return 0
  if (aMissing) return 1
  if (bMissing) return -1
  if (typeof a === "number" && typeof b === "number") return (a - b) * direction
  return String(a).localeCompare(String(b)) * direction
}

export function sortPegRows(rows: PegRowView[], key: PegSortKey | "board", direction: "asc" | "desc"): PegRowView[] {
  const sign: 1 | -1 = direction === "asc" ? 1 : -1
  return [...rows].sort((a, b) => {
    if (key === "board") return (a.order - b.order) * sign
    const primary = compareNullable(a[key], b[key], sign)
    if (primary !== 0) return primary
    return a.order - b.order
  })
}
