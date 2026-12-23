import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { NEWSLETTER } from "../lib/newsletter.ts"
import { SAMPLE_BRIEF, SAMPLE_TAPE, SAMPLE_WATCHLIST, SAMPLE_PLAYS, SAMPLE_STORIES, SAMPLE_CALENDAR, SAMPLE_YIELDS, SAMPLE_CATALYSTS } from "../lib/sample-brief.ts"

const page = readFileSync("app/sample-brief/page.tsx", "utf8")
const data = readFileSync("lib/sample-brief.ts", "utf8")

test("public sample stays a dated archive and does not read the member edition table", () => {
  assert.equal(SAMPLE_BRIEF.sessionDate, "2026-12-23")
  assert.match(page, /Archived sample/)
  assert.match(page, /Not live quotes/)
  assert.doesNotMatch(page, /createAdminClient|getResearchEdition|from\("white80_morning_editions"\)/)
  assert.doesNotMatch(data, /createAdminClient|getResearchEdition|from\("white80_morning_editions"\)/)
  assert.ok(SAMPLE_TAPE.every((row) => row.url.startsWith("https://") && row.time.length > 0))
  assert.ok(SAMPLE_WATCHLIST.every((card) => card.setup && card.trigger && card.invalidation))
})

test("sample brief CTAs use the live trial, price, signup route, and visible disclaimer", () => {
  assert.equal(NEWSLETTER.trialDays, 7)
  assert.equal(NEWSLETTER.priceInCents, 4900)
  assert.match(page, /href="\/#signup"/)
  assert.match(page, /data-placement="sample-brief"/)
  assert.match(page, /NEWSLETTER\.trialDays/)
  assert.match(page, /NEWSLETTER\.priceInCents/)
  assert.match(page, /Not financial advice — for informational and educational purposes only; trading involves risk/)
  assert.match(page, /href="\/terms"/)
  assert.match(page, /href="\/privacy"/)
  assert.match(page, /href="#brief"/)
  assert.match(page, /SampleBriefStickyCta/)
  assert.doesNotMatch(page, /guaranteed|get rich|risk[- ]free|sure thing/i)
})

test("December 23 sample includes six priced companies with evidence and clear counterarguments", () => {
  const stocks = [...SAMPLE_PLAYS, ...SAMPLE_WATCHLIST]
  assert.equal(SAMPLE_BRIEF.closeDate, "2026-12-22")
  assert.deepEqual(stocks.map(s => [s.ticker, s.close]), [
    ["CPAY", 464.10], ["FDS", 306.11], ["FLEX", 84.53], ["CEG", 279.81], ["CI", 261.59], ["VST", 148.22],
  ])
  for (const stock of stocks) {
    assert.ok(stock.target > 0 && stock.forwardPE > 0 && stock.analysts > 0)
    assert.ok(stock.setup && stock.invalidation)
    assert.equal(new URL(stock.filing).hostname, "www.sec.gov")
    assert.equal(stock.history, "https://stockanalysis.com/stocks/" + stock.ticker.toLowerCase() + "/history/")
    assert.equal(stock.consensus, "https://finance.yahoo.com/quote/" + stock.ticker + "/analysis")
  }
  assert.ok(SAMPLE_PLAYS.every(s => s.bullCase && s.bearCase && s.style))
  assert.match(page, /SAMPLE_PLAYS\.map/)
  assert.match(page, /SAMPLE_WATCHLIST\.map/)
  assert.match(page, /Stock Analysis/)
  assert.doesNotMatch(data, /price unavailable|supplied December|unsubscribe|access_token|retrievedAt/i)
})

test("the sample includes a unique futures snapshot, macro context, research and calendar", () => {
  assert.deepEqual(SAMPLE_TAPE.map(s => s.symbol), ["ES", "NQ", "YM", "RTY"])
  assert.ok(SAMPLE_TAPE.every(s => s.value > 0 && s.settlement > 0))
  assert.equal(SAMPLE_YIELDS.length, 3)
  assert.equal(SAMPLE_CATALYSTS.length, 3)
  assert.equal(SAMPLE_STORIES.length, 2)
  assert.equal(SAMPLE_CALENDAR.length, 4)
  for (const [, anchor] of page.matchAll(/href="#([a-z-]+)"/g)) {
    assert.ok(page.includes('id="' + anchor + '"'), "missing destination for " + anchor)
  }
})
