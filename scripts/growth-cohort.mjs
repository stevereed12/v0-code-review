import { pathToFileURL } from "node:url"
import { readCampaign, readCampaignVisitId } from "../lib/growth.ts"
import { NEWSLETTER } from "../lib/newsletter.ts"

const excluded = new Set(["incomplete", "incomplete_expired"])
const pct = (numerator, denominator) => denominator ? Math.round(1000 * numerator / denominator) / 10 : null
const newCounts = () => ({
  trackedVisitors: new Set(), matchedTrialVisitors: new Set(), trials: 0,
  unmatchedTrials: 0, maturedTrials: 0, maturedPaidTrials: 0, paidCustomers: 0, matchedPaidCustomers: 0,
})

export function trialStartedAt(subscription, startsAt, endsAt) {
  return subscription.metadata?.product_id === NEWSLETTER.id &&
    !excluded.has(subscription.status) &&
    Number.isInteger(subscription.trial_start) &&
    subscription.trial_start >= startsAt &&
    subscription.trial_start < endsAt ? subscription.trial_start : null
}

export function firstPaidAt(invoices, trialEnd, observedThrough) {
  return invoices.reduce((first, invoice) => {
    const paidAt = invoice.status_transitions?.paid_at
    return invoice.status === "paid" && invoice.amount_paid > 0 &&
      Number.isInteger(paidAt) && paidAt >= trialEnd && paidAt <= observedThrough
      ? Math.min(first ?? paidAt, paidAt) : first
  }, null)
}

export function scoreCohort(visits, trials, observedThrough) {
  const visitMap = new Map(visits.map(visit => [visit.id, visit]))
  const channels = new Map()
  const totals = newCounts()
  const group = (source, campaign) => {
    const key = JSON.stringify([source, campaign])
    if (!channels.has(key)) channels.set(key, { ...newCounts(), source, campaign })
    return channels.get(key)
  }
  for (const visit of visitMap.values()) {
    totals.trackedVisitors.add(visit.id)
    group(visit.source, visit.campaign ?? null).trackedVisitors.add(visit.id)
  }
  const firstByCustomer = new Map()
  const seen = new Set()
  for (const { subscription, trialStart, paidAt } of trials) {
    if (seen.has(subscription.id)) continue
    seen.add(subscription.id)
    const attribution = readCampaign(key => subscription.metadata?.[key])
    const source = attribution?.utm_source ?? "unattributed"
    const campaign = attribution?.utm_campaign ?? null
    const channel = group(source, campaign)
    const visit = visitMap.get(readCampaignVisitId(subscription.metadata?.campaign_visit_id))
    const matched = visit && visit.source === source && (visit.campaign ?? null) === campaign &&
      Date.parse(visit.visited_at) / 1000 <= trialStart + 60
    const trialEnd = subscription.trial_end ?? trialStart + NEWSLETTER.trialDays * 86400
    const hasPaid = Number.isInteger(paidAt) && paidAt >= trialEnd && paidAt <= observedThrough
    for (const row of [totals, channel]) {
      row.trials += 1
      if (matched) row.matchedTrialVisitors.add(visit.id)
      else row.unmatchedTrials += 1
      if (trialEnd <= observedThrough) {
        row.maturedTrials += 1
        if (hasPaid) row.maturedPaidTrials += 1
      }
    }
    const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id
    if (hasPaid && customerId) {
      const previous = firstByCustomer.get(customerId)
      if (!previous || paidAt < previous.paidAt) firstByCustomer.set(customerId, { channel, paidAt, matched })
    }
  }
  for (const { channel, matched } of firstByCustomer.values()) {
    channel.paidCustomers += 1
    if (matched) {
      channel.matchedPaidCustomers += 1
      totals.matchedPaidCustomers += 1
    }
  }
  totals.paidCustomers = firstByCustomer.size
  const summarize = row => ({
    ...row,
    trackedVisitors: row.trackedVisitors.size,
    matchedTrialVisitors: row.matchedTrialVisitors.size,
    visitorToTrialPercent: pct(row.matchedTrialVisitors.size, row.trackedVisitors.size),
    maturedTrialToPaidPercent: pct(row.maturedPaidTrials, row.maturedTrials),
  })
  return { totals: summarize(totals), channels: [...channels.values()].map(summarize) }
}

async function report() {
  const [start, end, asOf = new Date().toISOString()] = process.argv.slice(2)
  const dates = [start, end, asOf]
  if (dates.some(date => !date || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(date))) {
    throw new Error("Pass START END [AS_OF] as ISO timestamps with a timezone.")
  }
  const [startsAt, endsAt, observedThrough] = dates.map(date => Math.floor(Date.parse(date) / 1000))
  if (!(startsAt < endsAt && startsAt <= observedThrough && observedThrough <= Math.ceil(Date.now() / 1000))) throw new Error("Invalid cohort dates.")

  const { STRIPE_SECRET_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (!STRIPE_SECRET_KEY || !NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Missing Stripe or Supabase read configuration.")
  const [{ default: Stripe }, { createClient }] = await Promise.all([import("stripe"), import("@supabase/supabase-js")])
  const stripe = new Stripe(STRIPE_SECRET_KEY)
  const supabase = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const visits = []
  const cutoff = Math.min(endsAt, observedThrough + 1)
  const batchSize = 500
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase.from("white80_campaign_visits").select("id,source,campaign,visited_at")
      .gte("visited_at", new Date(startsAt * 1000).toISOString())
      .lt("visited_at", new Date(cutoff * 1000).toISOString())
      .order("visited_at").order("id").range(offset, offset + batchSize - 1)
    if (error || !data) throw new Error("Visit read failed. No partial totals were reported.")
    visits.push(...data)
    if (data.length < batchSize) break
  }
  const trials = []
  for await (const subscription of stripe.subscriptions.list({ status: "all", limit: 100, created: { gte: startsAt, lt: cutoff } })) {
    const trialStart = trialStartedAt(subscription, startsAt, cutoff)
    if (trialStart === null) continue
    const trialEnd = subscription.trial_end ?? trialStart + NEWSLETTER.trialDays * 86400
    let paidAt = null
    if (trialEnd <= observedThrough) {
      for await (const invoice of stripe.invoices.list({ subscription: subscription.id, status: "paid", limit: 100 })) {
        const paid = firstPaidAt([invoice], trialEnd, observedThrough)
        if (paid !== null) paidAt = Math.min(paidAt ?? paid, paid)
      }
    }
    trials.push({ subscription, trialStart, paidAt })
  }
  console.log(JSON.stringify({ start, end, asOf, ...scoreCohort(visits, trials, observedThrough) }, null, 2))
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  report().catch(error => {
    console.error(!(error instanceof Error) || "type" in error ? "Provider read failed. No partial totals were reported." : error.message)
    process.exitCode = 1
  })
}
