// In-memory twin of the SQL views in supabase/migrations/202612100001_grid_waitlist.sql.
// signup_rate = signups / unique visitors. reservation_rate = reservations / signups.
// Blank attribution is "(none)". A visitor who shows up under two sources counts in each
// source row and once in the totals.

export type GridDemandView = { visitorId: string | null; utmSource: string; utmContent: string }
export type GridDemandSignup = { utmSource: string; utmContent: string; reserved: boolean; wouldPay: string }

export type GridSourceRow = {
  utmSource: string
  utmContent: string
  uniqueVisitors: number
  signups: number
  reservations: number
  signupRate: number | null
  reservationRate: number | null
}

export type GridDemandReport = {
  bySource: GridSourceRow[]
  totals: {
    uniqueVisitors: number
    signups: number
    reservations: number
    signupRate: number | null
    reservationRate: number | null
  }
  wouldPay: { wouldPay: string; signups: number }[]
}

function rate(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null
  return Math.round((numerator / denominator) * 10000) / 10000
}

function bucket(value: string | null | undefined, empty: string): string {
  const text = (value ?? "").trim()
  return text || empty
}

export function summarizeGridDemand(input: { views: GridDemandView[]; signups: GridDemandSignup[] }): GridDemandReport {
  const visitors = new Map<string, Set<string>>()
  const signupCounts = new Map<string, { signups: number; reservations: number }>()
  const labels = new Map<string, { utmSource: string; utmContent: string }>()
  const everyone = new Set<string>()
  const pay = new Map<string, number>()

  const keyFor = (source: string, content: string) => {
    const utmSource = bucket(source, "(none)")
    const utmContent = bucket(content, "(none)")
    const key = `${utmSource}\0${utmContent}`
    labels.set(key, { utmSource, utmContent })
    return key
  }

  for (const view of input.views) {
    if (!view.visitorId) continue
    const key = keyFor(view.utmSource, view.utmContent)
    const set = visitors.get(key) ?? new Set<string>()
    set.add(view.visitorId)
    visitors.set(key, set)
    everyone.add(view.visitorId)
  }

  let signups = 0
  let reservations = 0
  for (const row of input.signups) {
    const key = keyFor(row.utmSource, row.utmContent)
    const current = signupCounts.get(key) ?? { signups: 0, reservations: 0 }
    current.signups += 1
    if (row.reserved) current.reservations += 1
    signupCounts.set(key, current)
    signups += 1
    if (row.reserved) reservations += 1
    const payLabel = bucket(row.wouldPay, "(unset)")
    pay.set(payLabel, (pay.get(payLabel) ?? 0) + 1)
  }

  const keys = new Set([...visitors.keys(), ...signupCounts.keys()])
  const bySource = [...keys].map((key) => {
    const label = labels.get(key) ?? { utmSource: "(none)", utmContent: "(none)" }
    const uniqueVisitors = visitors.get(key)?.size ?? 0
    const counts = signupCounts.get(key) ?? { signups: 0, reservations: 0 }
    return {
      ...label,
      uniqueVisitors,
      signups: counts.signups,
      reservations: counts.reservations,
      signupRate: rate(counts.signups, uniqueVisitors),
      reservationRate: rate(counts.reservations, counts.signups),
    }
  })
  bySource.sort((a, b) => a.utmSource.localeCompare(b.utmSource) || a.utmContent.localeCompare(b.utmContent))

  const wouldPay = [...pay.entries()]
    .map(([wouldPayLabel, count]) => ({ wouldPay: wouldPayLabel, signups: count }))
    .sort((a, b) => b.signups - a.signups || a.wouldPay.localeCompare(b.wouldPay))

  return {
    bySource,
    totals: {
      uniqueVisitors: everyone.size,
      signups,
      reservations,
      signupRate: rate(signups, everyone.size),
      reservationRate: rate(reservations, signups),
    },
    wouldPay,
  }
}
