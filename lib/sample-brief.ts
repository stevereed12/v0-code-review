/**
 * Dated public sample of The Daily Brief.
 *
 * Member editions live in `white80_morning_editions` and are readable only
 * with the service role after a membership check. This sample stays a static,
 * source-linked archive so `/sample-brief` still renders when the database or
 * env is unavailable, and so the member archive is never exposed.
 */

export const SAMPLE_BRIEF = {
  sessionDate: "2026-12-08",
  sessionLabel: "December 8, 2026",
  capturedLabel: "Premarket snapshots from 7:36–8:47 a.m. ET",
} as const

export const SAMPLE_SOURCES = {
  reuters: "https://www.reuters.com/business/wall-st-futures-edge-up-ai-firms-recover-fed-focus-2026-12-08/",
  barrons: "https://www.barrons.com/articles/tesla-stock-price-spacex-deal-0bdc1d6d",
  investopedia: "https://www.investopedia.com/5-things-to-know-stock-market-december-08-2026-12351715",
  fed: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
} as const

export type SampleTapeRow = {
  label: string
  value: string
  move: number | null
  time: string
  source: string
  url: string
}

export const SAMPLE_TAPE: readonly SampleTapeRow[] = [
  { label: "S&P 500 futures", value: "+0.24%", move: 0.24, time: "As of 8:47 a.m. ET", source: "Reuters", url: SAMPLE_SOURCES.reuters },
  { label: "Nasdaq-100 futures", value: "+0.44%", move: 0.44, time: "As of 8:47 a.m. ET", source: "Reuters", url: SAMPLE_SOURCES.reuters },
  { label: "Dow futures", value: "+0.09%", move: 0.09, time: "As of 8:47 a.m. ET", source: "Reuters", url: SAMPLE_SOURCES.reuters },
  { label: "Tesla (TSLA)", value: "$362.69", move: null, time: "Reported 7:36 a.m. ET", source: "Barron’s", url: SAMPLE_SOURCES.barrons },
  { label: "10-year Treasury yield", value: "5.013%", move: null, time: "Reported 8:20 a.m. ET", source: "Investopedia", url: SAMPLE_SOURCES.investopedia },
]

export const SAMPLE_TLDR = [
  "Nasdaq-100 futures were up more than the Dow at 8:47 a.m. ET, a modest rebound after the prior session’s slide.",
  "Tesla stayed under pressure in a separate snapshot after merger talks with SpaceX ended.",
  "Nvidia was bouncing before the bell, but the quarterly filing was still delayed.",
  "The 10-year Treasury yield was 5.013% as the Fed’s December meeting got underway.",
] as const

export const SAMPLE_CATALYSTS = [
  {
    title: "Index futures pointed to a higher open",
    body: "S&P 500, Nasdaq-100, and Dow futures were all higher at 8:47 a.m. ET, with Nasdaq-100 leading. That is a tape reading, not a forecast of the cash session.",
    source: "Reuters",
    url: SAMPLE_SOURCES.reuters,
  },
  {
    title: "Tesla still digesting the end of SpaceX talks",
    body: "Barron’s reported Tesla at $362.69 at 7:36 a.m. ET after merger talks with SpaceX ended. A company-specific selloff can run separately from an index bounce.",
    source: "Barron’s",
    url: SAMPLE_SOURCES.barrons,
  },
  {
    title: "Nvidia bounce vs. a delayed filing",
    body: "Nvidia was rebounding before the bell, but the quarterly filing was still delayed as the company evaluated internal controls. The useful question was what the filing would disclose.",
    source: "Reuters",
    url: SAMPLE_SOURCES.reuters,
  },
  {
    title: "Fed meeting and the 10-year yield",
    body: "The Fed’s December meeting was scheduled for Dec. 8–9. Investopedia reported the 10-year Treasury yield at 5.013% at 8:20 a.m. ET.",
    source: "Investopedia",
    url: SAMPLE_SOURCES.investopedia,
  },
] as const

export const SAMPLE_WATCHLIST = [
  {
    ticker: "TSLA",
    bias: "Under pressure",
    setup: "Company-specific weakness after SpaceX merger talks ended, while index futures were modestly higher.",
    catalyst: "Barron’s reported Tesla at $362.69 at 7:36 a.m. ET.",
    trigger: "Watch whether Tesla keeps trading on the deal news or starts moving with the broader rebound.",
    invalidation: "A sustained recovery that separates Tesla from the prior-session selloff would weaken the “still under pressure” read.",
    source: "Barron’s",
    url: SAMPLE_SOURCES.barrons,
  },
  {
    ticker: "NVDA",
    bias: "Bounce, unconfirmed",
    setup: "Premarket rebound while the quarterly filing was still delayed.",
    catalyst: "Reuters reported Nvidia recovering before the open as the company evaluated internal controls.",
    trigger: "The delayed filing is the next check. Read what it discloses before treating the bounce as confirmation.",
    invalidation: "If the filing raises new control or timing issues, the rebound alone would not hold the read.",
    source: "Reuters",
    url: SAMPLE_SOURCES.reuters,
  },
  {
    ticker: "US10Y",
    bias: "Yields in focus",
    setup: "A modest futures rebound into the first day of the December Fed meeting.",
    catalyst: "10-year yield reported at 5.013% at 8:20 a.m. ET; FOMC meeting scheduled for Dec. 8–9.",
    trigger: "Broad participation with steady yields would be more useful evidence than a narrow chip rebound.",
    invalidation: "If yields rose and the rebound stayed concentrated, the stronger index read would need more support.",
    source: "Investopedia",
    url: SAMPLE_SOURCES.investopedia,
  },
] as const
