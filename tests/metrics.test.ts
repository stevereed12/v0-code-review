import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { ingestMetricSnapshot, type MetricUpsert } from "../lib/metrics-ingest"
import { PEG_FIXTURE_AS_OF, SCOUT_FIXTURE_AS_OF, presentPegBoard, presentRocketScout, prepareMetricSnapshot } from "../lib/metrics"
import {
  METRICS_DISCLAIMER,
  METRICS_SOURCE,
  PEG_METHOD,
  SCOUT_STALE_NOTE,
  STALE_TARGET_CAVEAT,
  energyBookRows,
  filterPegRows,
  formatSubScore,
  localMetricsSeedAllowed,
  metricsEnabled,
  scoutIsStale,
  sortPegRows,
} from "../lib/metrics-view"

const pegFile = JSON.parse(readFileSync("fixtures/metrics/peg_board_latest.json", "utf8"))
const scoutFile = JSON.parse(readFileSync("fixtures/metrics/rocket_scout_latest.json", "utf8"))
const secret = "m".repeat(32)
const now = () => new Date("2026-12-15T12:00:00.000Z")
const forbidden = ["betty_critique_layer", "top10_rank", "top10_conviction", "energy_role", "energy_entry_call", "SENTINEL_ENTRY_DO_NOT_STORE", "1a22954a3fd10d83"]

function envelope(metric: "peg_board" | "rocket_scout", snapshot: unknown, asOf = metric === "peg_board" ? PEG_FIXTURE_AS_OF : SCOUT_FIXTURE_AS_OF) {
  return { metric, asOf, snapshot }
}

test("fixtures become subscriber snapshots with judgment fields removed", () => {
  const peg = prepareMetricSnapshot(envelope("peg_board", pegFile))
  assert.equal(peg.ok, true)
  if (!peg.ok) return
  assert.equal(peg.value.droppedKeys.includes("judgment_columns_review_before_public"), true)
  const pegStored = JSON.stringify(peg.value.payload)
  for (const key of forbidden) assert.equal(pegStored.includes(key), false, key)
  assert.equal("rows" in peg.value.payload && peg.value.payload.rows.length, 109)

  const scout = prepareMetricSnapshot(envelope("rocket_scout", scoutFile))
  assert.equal(scout.ok, true)
  if (!scout.ok) return
  assert.equal(scout.value.droppedKeys.includes("source_email"), true)
  assert.equal(scout.value.droppedKeys.includes("contracts"), true)
  const scoutStored = JSON.stringify(scout.value.payload)
  for (const key of [...forbidden, "brief@white80.io", "scoring_method_note", "Betty"]) assert.equal(scoutStored.includes(key), false, key)
  assert.equal("board" in scout.value.payload && scout.value.payload.board.length, 10)
})

test("a planted judgment field is dropped and never stored", () => {
  const snapshot = structuredClone(pegFile)
  snapshot.rows[0].top10_rank = 1
  snapshot.rows[0].top10_conviction = "High"
  snapshot.rows[0].energy_role = "Core"
  snapshot.rows[0].energy_entry_call = "SENTINEL_ENTRY_DO_NOT_STORE"
  snapshot.betty_critique_layer = { keep: true }
  const prepared = prepareMetricSnapshot(envelope("peg_board", snapshot))
  assert.equal(prepared.ok, true)
  if (!prepared.ok) return
  const stored = JSON.stringify(prepared.value.payload)
  for (const key of forbidden) assert.equal(stored.includes(key), false, key)
  assert.deepEqual(prepared.value.droppedKeys.filter((key) => key.startsWith("top10") || key.includes("energy_") || key === "betty_critique_layer").sort(), [
    "betty_critique_layer",
    "energy_entry_call",
    "energy_role",
    "top10_conviction",
    "top10_rank",
  ])
})

test("peg board view keeps the buy list, stale targets, and energy book", () => {
  const presented = presentPegBoard(PEG_FIXTURE_AS_OF, pegFile)
  assert.equal(presented.status, "ok")
  if (presented.status !== "ok") return
  assert.equal(presented.view.rowCount, 109)
  assert.equal(presented.view.buyCount, 37)
  assert.equal(presented.view.rows.filter((row) => row.onBuyList).length, 37)
  assert.equal(presented.view.rows.filter((row) => row.staleTarget).length, 40)
  assert.equal(presented.view.priceDate, "2026-12-11")
  const buy = filterPegRows(presented.view.rows, { buyListOnly: true, sector: "", query: "" })
  assert.equal(buy.length, 37)
  assert.equal(buy.every((row) => row.onBuyList), true)
  const byPeg = sortPegRows(presented.view.rows, "peg", "asc")
  assert.equal(byPeg.at(-1)?.peg, null)
  assert.notEqual(byPeg[0]?.peg, null)
  const energy = energyBookRows(presented.view.rows)
  assert.deepEqual(energy.map((item) => item.ticker), ["VRT", "BE", "TLN", "PWR", "CCJ", "OKLO"])
  assert.equal(energy.every((item) => item.row), true)
  assert.equal(energy.find((item) => item.ticker === "OKLO")?.speculative, true)
  assert.equal(energy.find((item) => item.ticker === "VRT")?.speculative, false)
  const viewText = JSON.stringify(presented.view)
  for (const key of forbidden) assert.equal(viewText.includes(key), false, key)
})

test("rocket scout shows null sub-scores as n/a and flags an 8-day-old board", () => {
  const presented = presentRocketScout(SCOUT_FIXTURE_AS_OF, scoutFile, now())
  assert.equal(presented.status, "ok")
  if (presented.status !== "ok") return
  assert.equal(presented.view.rows.length, 10)
  assert.equal(presented.view.rows[0]?.ticker, "AMD")
  assert.equal(presented.view.rows[0]?.state, "LAUNCHPAD")
  assert.equal(presented.view.rows[0]?.score, 84)
  const acceleration = presented.view.rows[0]?.subScores.find((score) => score.key === "acceleration")
  assert.equal(acceleration?.score, null)
  assert.equal(formatSubScore(acceleration?.score ?? null), "n/a")
  assert.equal(formatSubScore(100), "100")
  assert.equal(presented.view.rows.find((row) => row.ticker === "TLN")?.state, "FLIGHT")
  assert.equal(presented.view.stale, true)
  assert.equal(scoutIsStale(SCOUT_FIXTURE_AS_OF, new Date("2026-12-07T22:02:21.000Z")), false)
  assert.equal(scoutIsStale(SCOUT_FIXTURE_AS_OF, new Date("2026-12-07T22:02:22.000Z")), true)
  const viewText = JSON.stringify(presented.view)
  for (const key of [...forbidden, "brief@white80.io", "Betty"]) assert.equal(viewText.includes(key), false, key)
})

test("ingest upserts one row per metric and rejects bad calls without writing", async () => {
  const saved = new Map<string, MetricUpsert>()
  const deps = {
    secret,
    otherSecrets: ["p".repeat(32)],
    now,
    upsert: async (row: MetricUpsert) => { saved.set(row.metric, row) },
  }
  const endpoint = (body: unknown, headers: Record<string, string> = { authorization: `Bearer ${secret}`, "content-type": "application/json" }) =>
    new Request("https://www.white80.io/api/internal/metrics", { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) })

  const first = await ingestMetricSnapshot(endpoint(envelope("peg_board", pegFile)), deps)
  assert.equal(first.status, 200)
  assert.equal(first.headers.get("cache-control"), "no-store")
  const savedBody = await first.json()
  assert.equal(savedBody.status, "saved")
  assert.equal(savedBody.metric, "peg_board")
  assert.equal(saved.get("peg_board")?.as_of, PEG_FIXTURE_AS_OF)

  const replacement = structuredClone(pegFile)
  replacement.meta.as_of = "Dec 15, 2026, 5:52 AM PT (Dec 14 closes)"
  const again = await ingestMetricSnapshot(endpoint(envelope("peg_board", replacement, "2026-12-15T11:52:00.000Z")), deps)
  assert.equal(again.status, 200)
  assert.equal(saved.get("peg_board")?.as_of, "2026-12-15T11:52:00.000Z")

  const scout = await ingestMetricSnapshot(endpoint(envelope("rocket_scout", scoutFile)), deps)
  assert.equal(scout.status, 200)
  assert.equal(saved.size, 2)

  const poisoned = structuredClone(pegFile)
  poisoned.rows[0].energy_entry_call = "SENTINEL_ENTRY_DO_NOT_STORE"
  const dropped = await ingestMetricSnapshot(endpoint(envelope("peg_board", poisoned)), deps)
  assert.equal(dropped.status, 200)
  assert.equal(JSON.stringify(saved.get("peg_board")?.payload).includes("SENTINEL_ENTRY_DO_NOT_STORE"), false)

  const before = saved.get("peg_board")?.as_of
  assert.equal((await ingestMetricSnapshot(endpoint(envelope("peg_board", pegFile)), { ...deps, secret: undefined })).status, 503)
  assert.equal((await ingestMetricSnapshot(endpoint(envelope("peg_board", pegFile)), { ...deps, secret: "p".repeat(32), otherSecrets: ["p".repeat(32)] })).status, 503)
  assert.equal((await ingestMetricSnapshot(endpoint(envelope("peg_board", pegFile), {}), deps)).status, 401)
  assert.equal((await ingestMetricSnapshot(endpoint(envelope("peg_board", pegFile), { authorization: `Bearer ${secret}` }), deps)).status, 415)
  assert.equal((await ingestMetricSnapshot(endpoint("not json"), deps)).status, 400)
  assert.equal((await ingestMetricSnapshot(endpoint(JSON.stringify(envelope("peg_board", pegFile)).padEnd(512 * 1024 + 1, " ")), deps)).status, 413)
  assert.equal((await ingestMetricSnapshot(endpoint({ metric: "top10", asOf: PEG_FIXTURE_AS_OF, snapshot: pegFile }), deps)).status, 422)
  const badCount = structuredClone(pegFile)
  badCount.meta.row_count = 1
  assert.equal((await ingestMetricSnapshot(endpoint(envelope("peg_board", badCount)), deps)).status, 422)
  assert.equal((await ingestMetricSnapshot(endpoint(envelope("peg_board", pegFile, "2026-12-16T12:00:00.000Z")), deps)).status, 422)
  assert.equal(saved.get("peg_board")?.as_of, before)
})

test("the flag, seed guard, and member routes stay closed by default", () => {
  assert.equal(metricsEnabled({}), false)
  assert.equal(metricsEnabled({ WHITE80_METRICS_ENABLED: "1" }), false)
  assert.equal(metricsEnabled({ WHITE80_METRICS_ENABLED: "TRUE" }), false)
  assert.equal(metricsEnabled({ WHITE80_METRICS_ENABLED: "true" }), true)
  assert.equal(localMetricsSeedAllowed("http://127.0.0.1:3000"), true)
  assert.equal(localMetricsSeedAllowed("http://localhost:3000"), true)
  assert.equal(localMetricsSeedAllowed("https://127.0.0.1:3000"), false)
  assert.equal(localMetricsSeedAllowed("http://koxzzwklkuwujzdnxjdq.supabase.co"), false)
  assert.equal(localMetricsSeedAllowed("https://www.white80.io"), false)

  const seed = readFileSync("scripts/seed-metrics.mjs", "utf8")
  assert.match(seed, /localMetricsSeedAllowed/)
  assert.match(seed, /process\.exit\(1\)/)
  assert.doesNotMatch(seed, /supabase\.co/)

  for (const file of ["app/dashboard/peg-board/page.tsx", "app/dashboard/rocket-scout/page.tsx"]) {
    const source = readFileSync(file, "utf8")
    const hidden = source.indexOf("if (!metricsEnabled()) notFound()")
    const gate = source.indexOf("await requireMorningMembership(")
    const read = source.indexOf("await createClient()")
    assert.ok(hidden >= 0 && hidden < gate && gate < read, file)
    assert.doesNotMatch(source, /createAdminClient/)
  }
  const nav = readFileSync("components/metrics/metrics-nav.tsx", "utf8")
  assert.ok(nav.indexOf("if (!metricsEnabled()) return null") < nav.indexOf("/dashboard/peg-board"))
  assert.match(readFileSync("components/metrics/metrics-footer.tsx", "utf8"), /METRICS_DISCLAIMER/)
  assert.match(readFileSync("components/metrics/peg-board.tsx", "utf8"), /Buy list only/)
  assert.match(readFileSync("components/metrics/rocket-scout.tsx", "utf8"), /formatSubScore/)
  assert.equal(PEG_METHOD.includes("forward P/E divided by 2-year EPS growth"), true)
  assert.equal(PEG_METHOD.includes("at or below 1.2"), true)
  assert.equal(PEG_METHOD.includes("at least 25% upside"), true)
  assert.match(STALE_TARGET_CAVEAT, /52-week high may be stale/)
  assert.match(SCOUT_STALE_NOTE, /older than 8 days/)
  assert.match(METRICS_DISCLAIMER, /^Not investment advice\./)
  assert.equal(METRICS_SOURCE, "Yahoo Finance and public sources, delayed.")

  const migration = readFileSync("supabase/migrations/202612150001_metric_snapshots.sql", "utf8")
  assert.match(migration, /enable row level security/)
  assert.match(migration, /force row level security/)
  assert.match(migration, /private\.white80_paid_subscriber/)
  assert.match(migration, /subscription_status in \('active', 'trialing'\)/)
  assert.match(migration, /status in \('active', 'trialing'\)/)
  assert.match(migration, /email_confirmed_at is not null/)
  assert.match(migration, /grant select on public\.metric_snapshots to authenticated/)
  assert.match(migration, /grant select, insert, update on public\.metric_snapshots to service_role/)
  assert.doesNotMatch(migration, /grant insert on public\.metric_snapshots to authenticated/)
  assert.doesNotMatch(migration, /grant delete/)
  assert.match(migration, /metric in \('peg_board', 'rocket_scout'\)/)
  assert.match(migration, /\$\.\*\*\."top10_rank"/)
  assert.match(migration, /\$\.\*\*\."energy_entry_call"/)
  assert.match(migration, /\$\.\*\*\."betty_critique_layer"/)
})
