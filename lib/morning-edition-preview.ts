import type { ResearchEdition } from "./research-edition"

const filing = {
  url: "https://www.sec.gov/Archives/edgar/data/1/preview.htm",
  title: "Issuer filing",
  source: "SEC EDGAR",
  ticker: "TEST",
  date: "2026-11-26",
  form: "8-K" as const,
}
const altFiling = {
  ...filing,
  url: "https://www.sec.gov/Archives/edgar/data/2/second.htm",
  ticker: "ALT",
}
const story = (title: string, summary: string) => ({ title, summary, sources: [filing] })
const blurb = story(
  "Capacity and timing",
  "The filing describes a shift in how capacity is allocated, and the practical timing of shipments still has to be watched.",
)

const quote = (symbol: string, value: number) => ({
  asOf: "2026-11-27T12:55:00.000Z",
  source: "Yahoo Finance",
  sourceUrl: `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1m&range=5d`,
  value,
  kind: "trade" as const,
  session: "premarket" as const,
})
const target = (symbol: string, value: number) => ({
  asOf: "2026-11-26T17:30:00.000Z",
  source: "Yahoo Finance consensus",
  sourceUrl: `https://finance.yahoo.com/quote/${symbol}/analysis`,
  symbol,
  metric: "target" as const,
  value,
})

const yahoo = "https://query1.finance.yahoo.com/v8/finance/chart/ES=F?interval=1m&range=5d"
const row = (
  symbol: string,
  label: string,
  value: number,
  unit: "usd" | "points" | "percent",
  kind: "premarket-trade" | "futures-trade" | "treasury",
  reference?: { value: number; kind: "prior-close" | "prior-settlement" },
) => ({
  symbol,
  label,
  value,
  unit,
  kind,
  asOf: kind === "treasury" ? "2026-11-26" : "2026-11-27T12:50:00.000Z",
  session: kind === "futures-trade" ? "overnight" as const : kind === "treasury" ? "close" as const : "premarket" as const,
  source: kind === "treasury" ? "treasury.gov" : "Yahoo Finance",
  sourceUrl: kind === "treasury"
    ? "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/2026/all"
    : yahoo,
  ...(reference ? { reference: { ...reference, date: "2026-11-26" } } : {}),
})

const evidence = (url: string) => [{
  url,
  publisher: "Reuters" as const,
  reportedAt: "2026-11-27T12:40:00.000Z",
  timeKind: "observation" as const,
}]

/** Sample edition for the local preview route. Not a published member edition. */
export const morningEditionPreview: ResearchEdition = {
  schemaVersion: 1,
  editionId: "white80-2026-11-27",
  sessionDate: "2026-11-27",
  capturedAt: "2026-11-27T13:00:00.000Z",
  research: {
    mode: "public-source",
    limitations: ["Public-source research. No live quotes or numerical rankings."],
    stories: [blurb],
    filings: [filing, altFiling],
    cards: [
      {
        ticker: "TEST",
        why: "The filing describes a shift in capacity allocation.",
        bullCase: "More capacity could improve delivery deadlines.",
        bearCase: "Inventory may rise ahead of customer demand.",
        invalidation: "A delayed deployment would undermine the thesis.",
        sources: [filing],
      },
      {
        ticker: "ALT",
        why: "A second issuer updated its supply commentary.",
        bullCase: "A tighter supply chain could support pricing.",
        bearCase: "Customers may delay orders into the next quarter.",
        invalidation: "A guide-down in the next update would break the setup.",
        sources: [altFiling],
      },
    ],
    brief: {
      executive: blurb,
      market: [story("Overnight tone", "Index futures and the largest ETFs were mixed before the cash open, with leadership still narrow.")],
      outlook: [story("What to watch", "The next filing update is the item that would confirm or weaken the capacity story.")],
      secAnalysis: [],
      podcast: { kind: "show", url: "https://open.spotify.com/show/4Zd2pl9Wn9lMF9xAAASPYW" },
      pricing: [
        row("SPY", "SPY · S&P 500 ETF", 501.25, "usd", "premarket-trade", { value: 497, kind: "prior-close" }),
        row("QQQ", "QQQ · Nasdaq 100 ETF", 430, "usd", "premarket-trade", { value: 435.2, kind: "prior-close" }),
        row("DIA", "DIA · Dow ETF", 400.01, "usd", "premarket-trade", { value: 400, kind: "prior-close" }),
        row("IWM", "IWM · Russell 2000 ETF", 200, "usd", "premarket-trade", { value: 200, kind: "prior-close" }),
        row("ES", "S&P 500 futures", 6610, "points", "futures-trade", { value: 6580, kind: "prior-settlement" }),
        row("NQ", "Nasdaq 100 futures", 21000, "points", "futures-trade", { value: 21450, kind: "prior-settlement" }),
        row("GC", "Gold futures", 2000.04, "usd", "futures-trade", { value: 2000, kind: "prior-settlement" }),
        row("CL", "Crude oil futures", 78.4, "usd", "futures-trade"),
        row("US10Y", "U.S. Treasury 10-year", 4.18, "percent", "treasury"),
      ],
      reportedTape: [
        { symbol: "SPY", label: "SPY reported move", value: 0.42, unit: "pct-move", approximate: false, evidence: evidence("https://www.reuters.com/markets/us/spy-preview") },
        { symbol: "QQQ", label: "QQQ reported move", value: -0.67, unit: "pct-move", approximate: false, evidence: evidence("https://www.reuters.com/markets/us/qqq-preview") },
        { symbol: "ES", label: "S&P 500 futures level", value: 6610, unit: "points", approximate: false, evidence: evidence("https://www.reuters.com/markets/us/es-preview") },
      ],
      quant: [
        { symbol: "TEST", quote: quote("TEST", 80), metrics: [target("TEST", 100)] },
        { symbol: "ALT", quote: quote("ALT", 50), metrics: [target("ALT", 40)] },
        { symbol: "FLAT", quote: quote("FLAT", 100), metrics: [target("FLAT", 100.002)] },
        { symbol: "NONE", metrics: [] },
      ],
      flagship: {
        catalysts: [blurb],
        rotation: [story("Sector mix", "Leadership stayed with a handful of large technology names while the broader tape was quieter.")],
        verdict: {
          stance: "Mixed",
          call: story("The call", "Futures and the largest ETFs do not agree this morning, so the session opens without a single direction."),
          flip: "A broad reversal in the overnight leaders, confirmed by the cash open, would change this call.",
        },
        vibe: {
          headline: story("Vibe", "Positioning looks cautious even where the largest contracts are higher."),
          contrarian: "The quiet breadth can last longer than a single overnight swing, so one strong futures print is not a trend.",
        },
        signals: [
          { ticker: "TEST", setup: "Capacity commentary is the setup.", trigger: "A follow-through filing would trigger it.", risk: "A delay would break the timing.", sources: [filing] },
          { ticker: "ALT", setup: "Supply commentary is the setup.", trigger: "An order update would trigger it.", risk: "A guide-down would break it.", sources: [altFiling] },
          { ticker: "FLAT", setup: "The target and the quote are nearly unchanged.", trigger: "A fresh target revision would trigger it.", risk: "No revision leaves the idea idle.", sources: [filing] },
          { ticker: "NONE", setup: "No sourced quote is attached today.", trigger: "A sourced quote would trigger a comparison.", risk: "The comparison stays unavailable until then.", sources: [filing] },
        ],
      },
    },
  },
}
