import { z } from "zod"
import {
  formatAsOf,
  formatVelocity,
  scoutIsStale,
  type MetricKey,
  type PegBoardView,
  type PegRowView,
  type RocketScoutView,
  type ScoutRowView,
  type SubScoreView,
} from "./metrics-view"

export const FORBIDDEN_METRIC_KEYS = [
  "betty_critique_layer",
  "betty_critique",
  "top10",
  "top10_rank",
  "top10_conviction",
  "top_10",
  "top10_list",
  "energy_role",
  "energy_entry_call",
  "energy_entry",
  "entry",
  "entry_call",
  "entry_note",
  "entry_notes",
  "stop",
  "stop_note",
  "stop_notes",
  "trade_ticket",
  "trade_tickets",
  "positions",
  "position",
  "position_notes",
  "conviction",
  "judgment_columns_review_before_public",
  "source_email",
  "gmail_message_id",
  "contracts",
] as const

const forbidden = new Set<string>(FORBIDDEN_METRIC_KEYS)

export function dropForbiddenKeys(value: unknown, dropped: Set<string> = new Set()): { value: unknown; droppedKeys: string[] } {
  const cleaned = walk(value, dropped)
  return { value: cleaned, droppedKeys: [...dropped].sort() }
}

function walk(value: unknown, dropped: Set<string>): unknown {
  if (Array.isArray(value)) return value.map((item) => walk(item, dropped))
  if (!value || typeof value !== "object") return value
  const out: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (forbidden.has(key)) {
      dropped.add(key)
      continue
    }
    out[key] = walk(child, dropped)
  }
  return out
}

const ticker = z.string().regex(/^[A-Z][A-Z0-9.-]{0,9}$/)
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = new Date(`${value}T12:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
})
const finite = z.number().finite()
const nullableFinite = finite.nullable()
const flag = z.boolean().nullable()

const pegRowSchema = z.object({
  ticker,
  name: z.string().min(1).max(80),
  sector: z.string().min(1).max(80),
  industry: z.string().min(1).max(80).nullable(),
  in_screen_universe: z.boolean(),
  in_sp100: z.boolean(),
  tracked_name: z.boolean(),
  price: finite.positive(),
  price_date: day,
  mean_target: finite.positive(),
  n_analysts: z.number().int().nonnegative().max(500),
  upside_pct: finite,
  high_52w: finite.positive(),
  target_above_52w_high: z.boolean(),
  pct_below_52w_high: finite,
  market_cap: finite.nonnegative().nullable(),
  eps_last_reported_fy: finite.nullable(),
  eps_current_fy_est: finite.nullable(),
  eps_next_fy_est: finite.nullable(),
  eps_growth_2y_cagr_pct: nullableFinite,
  forward_pe: nullableFinite,
  peg: nullableFinite,
  fy1_eps_revision_90d_pct: nullableFinite,
  ev_to_sales: nullableFinite,
  cyclical_flag: flag,
  low_base_flag: flag,
  one_off_year_flag: flag,
  score: nullableFinite,
  meets_buy_rule: z.boolean(),
  on_buy_list: z.boolean(),
  over_40pct: z.boolean(),
  next_earnings_date: day.nullable(),
  energy_book: z.boolean(),
}).strip()

const pegSnapshotSchema = z.object({
  meta: z.object({
    as_of: z.string().min(1).max(200),
    price_date: day,
    data_asof_stamp_in_build: z.string().max(80).optional(),
    generated_at: z.string().max(40).optional(),
    source: z.string().max(300).optional(),
    row_count: z.number().int().positive().max(500),
    on_buy_list_count: z.number().int().nonnegative(),
    over_40pct_count: z.number().int().nonnegative(),
    energy_book: z.array(ticker).max(20),
    buy_list_rule: z.string().min(1).max(300),
    warnings: z.array(z.string().max(500)).max(50),
  }).strip(),
  rows: z.array(pegRowSchema).min(1).max(500),
}).strip().superRefine((snapshot, ctx) => {
  if (snapshot.meta.row_count !== snapshot.rows.length) {
    ctx.addIssue({ code: "custom", path: ["meta", "row_count"], message: "row_count must match rows" })
  }
  const buy = snapshot.rows.filter((row) => row.on_buy_list).length
  const over = snapshot.rows.filter((row) => row.over_40pct).length
  if (snapshot.meta.on_buy_list_count !== buy) {
    ctx.addIssue({ code: "custom", path: ["meta", "on_buy_list_count"], message: "on_buy_list_count must match rows" })
  }
  if (snapshot.meta.over_40pct_count !== over) {
    ctx.addIssue({ code: "custom", path: ["meta", "over_40pct_count"], message: "over_40pct_count must match rows" })
  }
  const seen = new Set<string>()
  snapshot.rows.forEach((row, index) => {
    if (seen.has(row.ticker)) ctx.addIssue({ code: "custom", path: ["rows", index, "ticker"], message: "duplicate ticker" })
    seen.add(row.ticker)
  })
})

const scoutState = z.enum(["LAUNCHPAD", "IGNITION", "FLIGHT", "ORBIT", "REENTRY", "WATCH"])
const subScore = z.object({
  score: finite.min(0).max(100).nullable(),
  note: z.string().max(400),
  consensus_target: finite.nullable().optional(),
  target_upside_pct: finite.nullable().optional(),
  technical: z.string().max(80).optional(),
  rs_vs_spy_pct: finite.nullable().optional(),
}).strip()

const scoutRowSchema = z.object({
  rank: z.number().int().min(1).max(100),
  ticker,
  layer: z.string().min(1).max(40),
  state: scoutState,
  stock_score: finite.min(0).max(100),
  contract_score: finite.min(0).max(100).nullable(),
  velocity_arrow: z.string().min(1).max(8),
  velocity: finite,
  price: finite.positive(),
  chg_3mo_pct: finite,
  sub_scores: z.object({
    bottleneck: subScore,
    revisions: subScore,
    acceleration: subScore,
    catalyst: subScore,
    expectation_gap: subScore,
    valuation: subScore,
    price_confirm: subScore,
  }).strip(),
  summary_prose: z.string().min(1).max(4000),
  catalysts_prose: z.string().min(1).max(4000),
  risk_prose: z.string().min(1).max(4000),
}).strip()

const historyRow = z.object({
  rank: z.number().int().min(1).max(100),
  ticker,
  state: scoutState,
  stock_score: finite.min(0).max(100),
  velocity: finite,
}).strip()

const scoutSnapshotSchema = z.object({
  headline: z.object({
    title: z.string().min(1).max(80),
    subtitle: z.string().min(1).max(80),
    board_title: z.string().min(1).max(80),
  }).strip(),
  context_prose: z.string().min(1).max(4000),
  state_legend: z.object({
    LAUNCHPAD: z.string().min(1).max(200),
    IGNITION: z.string().min(1).max(200),
    FLIGHT: z.string().min(1).max(200),
    ORBIT: z.string().min(1).max(200),
    REENTRY: z.string().min(1).max(200),
    WATCH: z.string().min(1).max(200),
  }).strip(),
  data_quality_flags: z.array(z.string().min(1).max(500)).max(30),
  board: z.array(scoutRowSchema).min(1).max(40),
  history: z.object({
    note: z.string().max(500).optional(),
  }).catchall(z.array(historyRow).max(40)).optional(),
}).strip().superRefine((snapshot, ctx) => {
  const seen = new Set<string>()
  snapshot.board.forEach((row, index) => {
    if (seen.has(row.ticker)) ctx.addIssue({ code: "custom", path: ["board", index, "ticker"], message: "duplicate ticker" })
    seen.add(row.ticker)
  })
})

export const pegSnapshotStoredSchema = pegSnapshotSchema
export const scoutSnapshotStoredSchema = scoutSnapshotSchema

export const metricIngestSchema = z.object({
  metric: z.enum(["peg_board", "rocket_scout"]),
  asOf: z.string().datetime({ offset: true }),
  snapshot: z.unknown(),
}).strip()

export type StoredPegSnapshot = z.infer<typeof pegSnapshotSchema>
export type StoredScoutSnapshot = z.infer<typeof scoutSnapshotSchema>

export interface PreparedMetric {
  metric: MetricKey
  asOf: string
  payload: StoredPegSnapshot | StoredScoutSnapshot
  droppedKeys: string[]
}

export function prepareMetricSnapshot(body: unknown): { ok: true; value: PreparedMetric } | { ok: false; issues: string[] } {
  const envelope = metricIngestSchema.safeParse(body)
  if (!envelope.success) return { ok: false, issues: issuePaths(envelope.error.issues) }
  const { value: cleaned, droppedKeys } = dropForbiddenKeys(envelope.data.snapshot)
  if (envelope.data.metric === "peg_board") {
    const parsed = pegSnapshotSchema.safeParse(cleaned)
    if (!parsed.success) return { ok: false, issues: issuePaths(parsed.error.issues) }
    return { ok: true, value: { metric: "peg_board", asOf: envelope.data.asOf, payload: parsed.data, droppedKeys } }
  }
  const parsed = scoutSnapshotSchema.safeParse(cleaned)
  if (!parsed.success) return { ok: false, issues: issuePaths(parsed.error.issues) }
  return { ok: true, value: { metric: "rocket_scout", asOf: envelope.data.asOf, payload: parsed.data, droppedKeys } }
}

function issuePaths(issues: { path: (string | number)[]; message: string }[]): string[] {
  return issues.slice(0, 5).map((issue) => `${issue.path.join(".")}: ${issue.message}`)
}

const SUB_SCORE_LABELS: { key: keyof StoredScoutSnapshot["board"][number]["sub_scores"]; label: string }[] = [
  { key: "bottleneck", label: "Bottleneck" },
  { key: "revisions", label: "Revisions" },
  { key: "acceleration", label: "Acceleration" },
  { key: "catalyst", label: "Catalyst" },
  { key: "expectation_gap", label: "Expectation gap" },
  { key: "valuation", label: "Valuation" },
  { key: "price_confirm", label: "Price confirm" },
]

export type Presented<T> = { status: "ok"; view: T } | { status: "invalid" }

export function presentPegBoard(asOf: string, payload: unknown): Presented<PegBoardView> {
  const { value } = dropForbiddenKeys(payload)
  const parsed = pegSnapshotSchema.safeParse(value)
  if (!parsed.success) return { status: "invalid" }
  const rows: PegRowView[] = parsed.data.rows.map((row, order) => ({
    ticker: row.ticker,
    name: row.name,
    sector: row.sector,
    price: row.price,
    upsidePct: row.upside_pct,
    forwardPe: row.forward_pe,
    epsGrowth2y: row.eps_growth_2y_cagr_pct,
    peg: row.peg,
    pctBelow52wHigh: row.pct_below_52w_high,
    nextEarningsDate: row.next_earnings_date,
    onBuyList: row.on_buy_list,
    over40: row.over_40pct,
    cyclical: row.cyclical_flag,
    lowBase: row.low_base_flag,
    oneOff: row.one_off_year_flag,
    staleTarget: row.target_above_52w_high,
    energyBook: row.energy_book,
    order,
  }))
  return {
    status: "ok",
    view: {
      asOf,
      asOfLabel: parsed.data.meta.as_of || formatAsOf(asOf),
      priceDate: parsed.data.meta.price_date,
      buyCount: parsed.data.meta.on_buy_list_count,
      rowCount: rows.length,
      rows,
    },
  }
}

export function presentRocketScout(asOf: string, payload: unknown, now: Date): Presented<RocketScoutView> {
  const { value } = dropForbiddenKeys(payload)
  const parsed = scoutSnapshotSchema.safeParse(value)
  if (!parsed.success) return { status: "invalid" }
  const rows: ScoutRowView[] = [...parsed.data.board].sort((a, b) => a.rank - b.rank).map((row) => ({
    rank: row.rank,
    ticker: row.ticker,
    layer: row.layer,
    state: row.state,
    score: row.stock_score,
    velocity: formatVelocity(row.velocity_arrow, row.velocity),
    price: row.price,
    change3m: row.chg_3mo_pct,
    summary: row.summary_prose,
    catalysts: row.catalysts_prose,
    risk: row.risk_prose,
    subScores: SUB_SCORE_LABELS.map(({ key, label }): SubScoreView => {
      const score = row.sub_scores[key]
      return { key, label, score: score.score, note: score.note }
    }),
  }))
  const states = (["LAUNCHPAD", "IGNITION", "FLIGHT", "ORBIT", "REENTRY", "WATCH"] as const).map((state) => ({
    state,
    meaning: parsed.data.state_legend[state],
  }))
  return {
    status: "ok",
    view: {
      asOf,
      asOfLabel: formatAsOf(asOf),
      stale: scoutIsStale(asOf, now),
      title: parsed.data.headline.title,
      subtitle: parsed.data.headline.subtitle,
      boardTitle: parsed.data.headline.board_title,
      context: parsed.data.context_prose,
      states,
      quality: parsed.data.data_quality_flags,
      rows,
    },
  }
}

export const PEG_FIXTURE_AS_OF = "2026-12-14T13:52:00.000Z"
export const SCOUT_FIXTURE_AS_OF = "2026-11-29T22:02:21.000Z"
