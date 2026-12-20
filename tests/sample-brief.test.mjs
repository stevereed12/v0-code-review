import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { NEWSLETTER } from "../lib/newsletter.ts"
import { SAMPLE_BRIEF, SAMPLE_TAPE, SAMPLE_WATCHLIST } from "../lib/sample-brief.ts"

const page = readFileSync("app/sample-brief/page.tsx", "utf8")
const data = readFileSync("lib/sample-brief.ts", "utf8")

test("public sample stays a dated archive and does not read the member edition table", () => {
  assert.equal(SAMPLE_BRIEF.sessionDate, "2026-12-08")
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
