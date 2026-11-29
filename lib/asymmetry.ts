import type { MorningEdition } from "./morning-edition"

export type ScenarioInputs = { reference: number; bull: number; base: number; bear: number; horizonDays: number }
export type Probabilities = { bull: number; base: number; bear: number }

// Price-only, unleveraged long equity scenarios; excludes fees, dividends and taxes.
export function calculateAsymmetry(input: ScenarioInputs, probabilities?: Probabilities) {
  const { reference, bull, base, bear, horizonDays } = input
  if (![reference, bull, base, bear, horizonDays].every(Number.isFinite) ||
    reference <= 0 || bear < 0 || bear >= reference || bull <= reference ||
    base < bear || base > bull || !Number.isInteger(horizonDays) || horizonDays < 1 || horizonDays > 730) return null
  const returns = { bull: (bull / reference - 1) * 100, base: (base / reference - 1) * 100, bear: (bear / reference - 1) * 100 }
  const ratio = returns.bull / -returns.bear
  if (![returns.bull, returns.base, returns.bear, ratio].every(Number.isFinite)) return null
  const valid = probabilities && Object.values(probabilities).every(p => Number.isFinite(p) && p >= 0 && p <= 100) &&
    Math.abs(probabilities.bull + probabilities.base + probabilities.bear - 100) < 1e-8
  const expected = valid && probabilities ? (returns.bull * probabilities.bull + returns.base * probabilities.base + returns.bear * probabilities.bear) / 100 : null
  return { returns, ratio, expected: expected !== null && Number.isFinite(expected) ? expected : null }
}

export function editionAsymmetry(edition: MorningEdition) {
  const evidence = new Map(edition.evidence.map(e => [e.id, e]))
  const scenarios = (edition.scenarioResearch ?? []).flatMap(s => {
    const metrics = calculateAsymmetry({ reference: s.referencePrice, bull: s.bull.targetPrice, base: s.base.targetPrice, bear: s.bear.targetPrice, horizonDays: s.horizonDays })
    if (!metrics) return []
    const sources = [...new Set([s.bull, s.base, s.bear].flatMap(c => c.evidenceIds))].flatMap(id => {
      const e = evidence.get(id)
      return e && e.kind !== "quote" && e.tickers.includes(s.ticker) ? [e] : []
    })
    return [{ ...s, metrics, sources }]
  })
  return { sessionDate: edition.sessionDate, market: { score: null, reason: "A market-wide score requires a representative universe, point-in-time inputs and historical calibration." }, scenarios,
    qualitative: edition.tickerIntelligence.filter(t => t.commentary !== null).map(t => ({
      ticker: t.ticker, commentary: t.commentary!, sources: t.commentary!.evidenceIds.flatMap(id => {
        const e = evidence.get(id)
        return e && e.kind !== "quote" && e.tickers.includes(t.ticker) ? [e] : []
      }),
    })) }
}
