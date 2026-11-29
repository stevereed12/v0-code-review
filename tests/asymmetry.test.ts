import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { calculateAsymmetry, editionAsymmetry } from "../lib/asymmetry"
import { morningEditionSchema } from "../lib/morning-edition"

const input = { reference: 100, bull: 140, base: 110, bear: 90, horizonDays: 90 }
const raw = JSON.parse(readFileSync("tests/fixtures/morning-edition.json", "utf8"))
test("scenario math and optional probability weighting", () => {
  const r = calculateAsymmetry(input, { bull: 30, base: 50, bear: 20 })!
  assert.ok(Math.abs(r.ratio - 4) < 1e-9)
  assert.ok(Math.abs(r.expected! - 15) < 1e-9)
  assert.equal(calculateAsymmetry(input)?.expected, null)
  assert.equal(calculateAsymmetry(input, { bull: 30, base: 50, bear: 30 })?.expected, null)
  assert.equal(calculateAsymmetry(input, { bull: -10, base: 60, bear: 50 })?.expected, null)
})
test("reject invalid targets and horizons; allow total loss", () => {
  for (const invalid of [{ reference: 0 }, { bull: 100 }, { bear: 100 }, { bear: -1 }, { base: 141 }, { horizonDays: 0 }, { horizonDays: 1.5 }, { bull: Infinity }]) {
    assert.equal(calculateAsymmetry({ ...input, ...invalid }), null)
  }
  assert.equal(calculateAsymmetry({ ...input, bear: 0 })?.returns.bear, -100)
})
test("legacy edition remains compatible and no market score is fabricated", () => {
  const r = editionAsymmetry(morningEditionSchema.parse(raw))
  assert.equal(r.market.score, null)
  assert.equal(r.scenarios.length, 0)
  assert.equal(r.qualitative[0].ticker, "TEST")
})
test("scenario contract requires scoped, nonfuture evidence and matching reference price", () => {
  const ed = structuredClone(raw)
  ed.evidence.push({ id: "news:test", kind: "news", tickers: ["TEST"], title: "Synthetic test", source: "Fixture", url: "https://example.com/news", time: ed.capturedAt })
  const c = (targetPrice: number) => ({ targetPrice, rationale: "Synthetic assumption", evidenceIds: ["news:test"] })
  ed.scenarioResearch = [{ ticker: "TEST", horizonDays: 90, methodology: "Fixture only", referencePrice: 108, bull: c(140), base: c(110), bear: c(90), invalidation: "Fixture only" }]
  assert.equal(editionAsymmetry(morningEditionSchema.parse(ed)).scenarios.length, 1)
  ed.scenarioResearch[0].referencePrice = 100
  assert.equal(morningEditionSchema.safeParse(ed).success, false)
  ed.scenarioResearch[0].referencePrice = 108
  ed.evidence.at(-1).tickers = ["OTHER"]
  assert.equal(morningEditionSchema.safeParse(ed).success, false)
  ed.evidence.at(-1).tickers = ["TEST"]
  ed.evidence.at(-1).time = "2026-11-28T13:20:00.000Z"
  assert.equal(morningEditionSchema.safeParse(ed).success, false)
})
test("Pro route gates data before reading; public route only redirects", () => {
  const route = readFileSync("app/dashboard/asymmetry/page.tsx", "utf8")
  const gate = route.indexOf('await requireMorningMembership("/dashboard/asymmetry")')
  assert.ok(gate >= 0 && gate < route.indexOf("await getRocketEdition("))
  const entry = readFileSync("app/asymmetry/page.tsx", "utf8")
  assert.ok(entry.includes('redirect("/dashboard/asymmetry")'))
  assert.doesNotMatch(entry, /getRocketEdition|ScenarioCalculator/)
})
