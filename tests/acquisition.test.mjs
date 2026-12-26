import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { test } from "node:test"
import { arrivalCampaign, campaignLink, isPublicGrowthPage, organicSearchCampaign, readCampaign, readCampaignVisitId, readPlacement, SAMPLE_BRIEF_PATH, sampleDistribution, trialCampaignLink } from "../lib/growth.ts"
import { firstPaidAt, scoreCohort, trialStartedAt } from "../scripts/growth-cohort.mjs"
import { hasIsolatedPreviewDatabase, newsletterCheckoutKey, vercelPreviewOrigins } from "../lib/newsletter-checkout-config.ts"

const url = path => new URL(path, import.meta.url).href
const mock = source => "data:text/javascript," + encodeURIComponent(source)
const paths = new Map([
  ["@/lib/growth", url("../lib/growth.ts")],
  ["@/lib/newsletter", url("../lib/newsletter.ts")],
  ["@/lib/newsletter-checkout-config", mock('export const newsletterCheckoutKey = () => "fake-test-key"; export const vercelPreviewOrigins = () => ["https://white80-preview.vercel.app"]')],
  ["next/headers", mock("export const headers = async () => new Headers()")],
  ["stripe", mock('export default class Stripe { checkout = { sessions: { create: async payload => (globalThis.checkoutPayload = payload, { url: "https://checkout.stripe.test/example" }) } } }')],
  ["@/lib/supabase/admin", mock('export const createAdminClient = () => ({ from: table => ({ upsert: async (row, options) => { globalThis.visitWrite = { table, row, options }; return { error: globalThis.visitUnavailable ?? null } } }) })')],
])
const hooks = registerHooks({ resolve: (specifier, context, next) => paths.has(specifier)
  ? { url: paths.get(specifier), shortCircuit: true }
  : next(specifier, context) })
const [{ POST }, { startNewsletterCheckout }] = await Promise.all([
  import("../app/api/acquisition/visit/route.ts"),
  import("../app/actions/newsletter-checkout.ts"),
])
hooks.deregister()

const visitId = "12345678-1234-4abc-8def-123456789abc"
const secondVisitId = "87654321-1234-4abc-8def-123456789abc"
const trialStart = 1800000000
const week = 604800
const started = { id: "sub_1", metadata: { product_id: "white80-newsletter" }, status: "trialing", trial_start: trialStart }

test("public sample uses distinct, allowed first-touch channels and a recognized trial placement", () => {
  assert.equal(isPublicGrowthPage(SAMPLE_BRIEF_PATH), true)
  assert.equal(isPublicGrowthPage(SAMPLE_BRIEF_PATH + "/private"), false)
  assert.equal(readPlacement("sample-brief"), "sample-brief")
  const link = sampleDistribution.x.split(" ").at(-1)
  assert.ok(sampleDistribution.x.length - link.length + 23 <= 280)
  for (const [source, href] of Object.entries({ x: link, podcast: sampleDistribution.podcast, referral: sampleDistribution.referral })) {
    const url = new URL(href)
    assert.equal(url.origin, "https://www.white80.io")
    assert.equal(url.pathname, SAMPLE_BRIEF_PATH)
    assert.equal(readCampaign(k => url.searchParams.get(k))?.utm_source, source)
    assert.equal(url.searchParams.get("utm_campaign"), "first-100")
  }
})

test("preview accounts require both a test Stripe key and a non-production Supabase ref", () => {
  const productionRef = "koxzzwklkuwujzdnxjdq"
  const previewRef = "qa123456789012345678"
  const settings = { VERCEL_ENV: "preview", STRIPE_SECRET_KEY: "sk_live_fixture", STRIPE_PREVIEW_SECRET_KEY: "sk_test_fixture",
    WHITE80_PREVIEW_SUPABASE_REF: previewRef, NEXT_PUBLIC_SUPABASE_URL: `https://${previewRef}.supabase.co`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture", SUPABASE_SERVICE_ROLE_KEY: "fixture" }
  assert.equal(hasIsolatedPreviewDatabase(settings), true)
  assert.equal(newsletterCheckoutKey(settings), "sk_test_fixture")
  assert.equal(newsletterCheckoutKey({ ...settings, STRIPE_PREVIEW_SECRET_KEY: "sk_live_fixture" }), undefined)
  assert.equal(newsletterCheckoutKey({ ...settings, SUPABASE_SERVICE_ROLE_KEY: undefined }), undefined)
  assert.equal(newsletterCheckoutKey({ ...settings, NEXT_PUBLIC_SUPABASE_URL: `https://${productionRef}.supabase.co` }), undefined)
  assert.equal(newsletterCheckoutKey({ ...settings, WHITE80_PREVIEW_SUPABASE_REF: productionRef,
    NEXT_PUBLIC_SUPABASE_URL: `https://${productionRef}.supabase.co` }), undefined)
  assert.equal(newsletterCheckoutKey({ ...settings, VERCEL_ENV: "production" }), "sk_live_fixture")
  assert.equal(newsletterCheckoutKey({ ...settings, VERCEL_ENV: undefined, VERCEL_URL: "example.vercel.app" }), undefined)
  assert.deepEqual(vercelPreviewOrigins({ VERCEL_URL: "white80-preview.vercel.app", VERCEL_BRANCH_URL: "white80.io" }),
    ["https://white80-preview.vercel.app"])
})

test("tagged links go directly to signup with the original offer", () => {
  const trial = new URL(trialCampaignLink("spotify", "the-tape-and-the-thesis"))
  assert.equal(trial.origin, "https://www.white80.io")
  assert.equal(trial.pathname, "/")
  assert.equal(trial.hash, "#signup")
  assert.deepEqual(Object.fromEntries(trial.searchParams), {
    utm_source: "spotify", utm_medium: "podcast", utm_campaign: "the-tape-and-the-thesis",
  })
  assert.equal(new URL(trialCampaignLink("referral")).searchParams.get("utm_medium"), "referral")
})

test("search classification recognizes search domains without reading their query", () => {
  const expected = { utm_source: "search", utm_medium: "organic-search" }
  assert.deepEqual(organicSearchCampaign("https://www.google.co.uk/search?q=private"), expected)
  assert.deepEqual(organicSearchCampaign("https://www.bing.com/search?q=private"), expected)
  for (const invalid of ["bad", "https://google.com.example.com", "https://white80.io", "ftp://google.com"]) {
    assert.equal(organicSearchCampaign(invalid), null)
  }
})

test("campaign identifiers and public pages are allowlisted", () => {
  const unknown = { utm_source: "x", utm_medium: "name@example.test", utm_campaign: "unexpected" }
  assert.deepEqual(readCampaign(key => unknown[key]), { utm_source: "x" })
  assert.equal(readCampaignVisitId(visitId), visitId)
  assert.equal(readCampaignVisitId(visitId.replace("-4abc", "-1abc")), null)
  assert.equal(isPublicGrowthPage("/research/example"), true)
  for (const path of ["/dashboard", "/subscribed", "/auth/login", "/researcher", "/api"]) {
    assert.equal(isPublicGrowthPage(path), false)
  }
})

function visitRequest(body, extra = {}) {
  return new Request("https://www.white80.io/api/acquisition/visit", {
    method: "POST",
    headers: { Origin: "https://www.white80.io", "Sec-Fetch-Site": "same-origin", "Content-Type": "application/json", ...extra },
    body: typeof body === "string" ? body : JSON.stringify(body),
  })
}

test("intake validates origin, body and source before storage", async () => {
  const body = { id: visitId, utm_source: "spotify" }
  assert.equal((await POST(visitRequest(body, { Origin: "https://other.example" }))).status, 403)
  assert.equal((await POST(visitRequest(body, { "Sec-Fetch-Site": "cross-site" }))).status, 403)
  assert.equal((await POST(visitRequest(body, { "Content-Type": "text/plain" }))).status, 415)
  assert.equal((await POST(visitRequest("x".repeat(513)))).status, 413)
  assert.equal((await POST(visitRequest("null"))).status, 400)
  assert.equal((await POST(visitRequest({ ...body, utm_source: "unknown" }))).status, 400)
  assert.equal(globalThis.visitWrite, undefined)
})

test("intake keeps no email or other arbitrary fields and inserts idempotently", async () => {
  const response = await POST(visitRequest({ id: visitId, utm_source: "spotify", utm_medium: "podcast", email: "private@example.test" }))
  assert.equal(response.status, 204)
  assert.deepEqual(globalThis.visitWrite, {
    table: "white80_campaign_visits", row: { id: visitId, source: "spotify", medium: "podcast", campaign: undefined },
    options: { onConflict: "id", ignoreDuplicates: true },
  })
})

test("checkout preserves the existing seven-day trial and copies verified shape to Stripe", async () => {
  const form = new FormData()
  for (const [key, value] of Object.entries({
    email: "visitor@example.test", utm_source: "spotify", utm_medium: "podcast",
    utm_campaign: "the-tape-and-the-thesis", campaign_visit_id: visitId,
  })) form.set(key, value)
  assert.equal((await startNewsletterCheckout({ status: "idle" }, form)).status, "ready")
  assert.equal(globalThis.checkoutPayload.subscription_data.trial_period_days, 7)
  assert.equal(globalThis.checkoutPayload.line_items[0].price_data.unit_amount, 4900)
  assert.equal(globalThis.checkoutPayload.subscription_data.metadata.campaign_visit_id, visitId)
  assert.equal(globalThis.checkoutPayload.metadata.utm_campaign, "the-tape-and-the-thesis")
  form.set("utm_source", "not-allowlisted")
  assert.equal((await startNewsletterCheckout({ status: "idle" }, form)).status, "ready")
  assert.equal(globalThis.checkoutPayload.metadata.campaign_visit_id, undefined)
})

test("only completed newsletter trials count and the period is half-open", () => {
  assert.equal(trialStartedAt(started, trialStart, trialStart + week), trialStart)
  assert.equal(trialStartedAt({ ...started, status: "incomplete" }, trialStart, trialStart + week), null)
  assert.equal(trialStartedAt({ ...started, metadata: {} }, trialStart, trialStart + week), null)
  assert.equal(trialStartedAt(started, trialStart - week, trialStart), null)
})

test("only the first positive paid invoice in the observation counts", () => {
  const invoice = (amount_paid, paid_at, status = "paid") => ({ amount_paid, status, status_transitions: { paid_at } })
  const trialEnd = trialStart + week
  const invoices = [invoice(0, trialStart), invoice(4900, trialStart + week * 2),
    invoice(4900, trialEnd, "open"), invoice(4900, trialEnd + 1), invoice(4900, trialEnd - 1)]
  assert.equal(firstPaidAt(invoices, trialEnd, trialEnd), null)
  assert.equal(firstPaidAt(invoices, trialEnd, trialStart + week * 2), trialEnd + 1)
})

test("scorecard links only matching visits, dedupes trials and payer identities, and keeps immature trials separate", () => {
  const now = trialStart + week + 100
  const visits = [
    { id: visitId, source: "spotify", campaign: "the-tape-and-the-thesis", visited_at: new Date((trialStart - 20) * 1000).toISOString() },
    { id: secondVisitId, source: "x", campaign: "first-100", visited_at: new Date((trialStart - 20) * 1000).toISOString() },
  ]
  const subscription = { ...started, customer: "same-payer", trial_end: trialStart + week, metadata: {
    ...started.metadata, utm_source: "spotify", utm_campaign: "the-tape-and-the-thesis", campaign_visit_id: visitId,
  } }
  const paid = { subscription, trialStart, paidAt: now - 30 }
  const trials = [paid, paid,
    { trialStart, paidAt: now - 15, subscription: { ...subscription, id: "sub_2", metadata: { ...subscription.metadata, utm_source: "x", utm_campaign: "first-100" } } },
    { trialStart: now, paidAt: null, subscription: { ...subscription, id: "sub_3", trial_end: now + week, metadata: started.metadata } },
  ]
  const { totals, channels } = scoreCohort(visits, trials, now)
  assert.equal(totals.trackedVisitors, 2)
  assert.equal(totals.matchedTrialVisitors, 1)
  assert.equal(totals.trials, 3)
  assert.equal(totals.unmatchedTrials, 2)
  assert.equal(totals.paidCustomers, 1)
  assert.equal(totals.matchedPaidCustomers, 1)
  assert.equal(totals.maturedTrials, 2)
  assert.equal(totals.visitorToTrialPercent, 50)
  assert.equal(channels.find(row => row.source === "x").paidCustomers, 0)
  assert.equal(channels.find(row => row.source === "unattributed").maturedTrialToPaidPercent, null)
})

test("social domains are attributed without retaining the referrer path, identifiers or a guessed campaign", () => {
  for(const [host,source] of [["l.instagram.com","instagram"],["m.facebook.com","facebook"],["tiktok.com","tiktok"],["www.youtube.com","youtube"]]) {
    assert.deepEqual(arrivalCampaign(new URLSearchParams(),"https://"+host+"/private?user=xyz"),{utm_source:source,utm_medium:"referral"})
  }
  for(const ref of ["https://instagram.com.example.net","https://fakefacebook.com","ftp://tiktok.com","bad",""]) {
    assert.equal(arrivalCampaign(new URLSearchParams(),ref),null)
  }
  assert.deepEqual(arrivalCampaign(new URLSearchParams("utm_source=x"),"https://facebook.com"),{utm_source:"x"})
  assert.deepEqual(arrivalCampaign(new URLSearchParams(),"https://www.google.com/search?q=hidden"),{utm_source:"search",utm_medium:"organic-search"})
})

test("sample links preserve platform and visit ID through mock checkout and its subscription", async () => {
  for(const source of ["instagram","facebook","tiktok","youtube"]) {
    const link=new URL(campaignLink(SAMPLE_BRIEF_PATH,source))
    const campaign=arrivalCampaign(link.searchParams,"")
    assert.deepEqual(campaign,{utm_source:source,utm_medium:"organic-social",utm_campaign:"first-100"})
    assert.equal(link.pathname,"/sample-brief")
    assert.equal((await POST(visitRequest({id:visitId,...campaign}))).status,204)
    assert.equal(globalThis.visitWrite.row.source,source)
    const form=new FormData()
    for(const [key,value] of Object.entries({...campaign,email:"visitor@example.test",placement:"sample-brief",campaign_visit_id:visitId})) form.set(key,value)
    assert.equal((await startNewsletterCheckout({status:"idle"},form)).status,"ready")
    for(const data of [globalThis.checkoutPayload.metadata,globalThis.checkoutPayload.subscription_data.metadata]) {
      assert.equal(data.utm_source,source)
      assert.equal(data.campaign_visit_id,visitId)
      assert.equal(data.utm_campaign,"first-100")
    }
  }
})
