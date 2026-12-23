// A single, edited public edition. Keep paid editions and delivery metadata out of this module.
export const SAMPLE_BRIEF = {
  sessionDate: "2026-12-23",
  sessionLabel: "Wednesday, December 23, 2026",
  closeDate: "2026-12-22",
  closeLabel: "Dec 22",
  stance: "Mixed",
  podcast: "https://open.spotify.com/show/4FeJKBVNZyDNOqZazV0AiD",
  treasury: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/2026/all?type=daily_treasury_yield_curve&field_tdr_date_value=2026&page&_format=csv",
} as const

export const SAMPLE_TLDR = [
  {
    label: "Before the bell",
    summary: "Dow futures lead, up 0.36%. The Nasdaq-100 is barely positive. The first test is November’s inflation report at 8:30 a.m. ET."
  },
  {
    label: "Power",
    summary: "Vistra and Constellation secured payments for keeping power available in 2029–30. Constellation could give some of that benefit back through a smaller nuclear tax credit."
  },
  {
    label: "Beyond the chips",
    summary: "Flex plans to spin off its data center business. Axiom’s first separate financials should tell us how much cash is left after building out capacity."
  }
] as const

export const SAMPLE_TAPE = [
  {
    label: "S&P 500",
    symbol: "ES",
    value: 7397.25,
    settlement: 7383.5,
    time: "8:17 a.m. ET",
    url: "https://finance.yahoo.com/quote/ES%3DF/"
  },
  {
    label: "Nasdaq-100",
    symbol: "NQ",
    value: 27823.75,
    settlement: 27814.5,
    time: "8:17 a.m. ET",
    url: "https://finance.yahoo.com/quote/NQ%3DF/"
  },
  {
    label: "Dow",
    symbol: "YM",
    value: 50357,
    settlement: 50174,
    time: "8:17 a.m. ET",
    url: "https://finance.yahoo.com/quote/YM%3DF/"
  },
  {
    label: "Russell 2000",
    symbol: "RTY",
    value: 2702.7,
    settlement: 2696.8,
    time: "8:17 a.m. ET",
    url: "https://finance.yahoo.com/quote/RTY%3DF/"
  }
] as const

export const SAMPLE_YIELDS = [
  {
    label: "2-year",
    value: 4.85
  },
  {
    label: "10-year",
    value: 5.02
  },
  {
    label: "30-year",
    value: 5.41
  }
] as const

export const SAMPLE_PLAYS = [
  {
    ticker: "CPAY",
    company: "Corpay",
    close: 464.1,
    target: 515.94,
    forwardPE: 14.55,
    analysts: 18,
    rating: "Buy",
    history: "https://stockanalysis.com/stocks/cpay/history/",
    consensus: "https://finance.yahoo.com/quote/CPAY/analysis",
    filing: "https://www.sec.gov/Archives/edgar/data/1175454/000117545426000071/flt-20261221.htm",
    style: "Contrarian",
    score: 68,
    setup: "Corpay named Steve Greene as its next finance chief, effective January 15. He keeps responsibility for acquisitions. Management reaffirmed its outlook, so the first test is how the company pays for its deals.",
    bullCase: "Greene already knows Corpay’s acquisition portfolio, which could make it easier to keep integration on track through the handoff.",
    bearCase: "Experience making deals does not guarantee capital discipline. Weak cash generation or an increased reliance on borrowing could outweigh steady revenue growth.",
    invalidation: "The first results under Greene cut the 2027 organic revenue growth outlook or disclose a material cash shortfall tied to payments operations or acquisition integration."
  },
  {
    ticker: "FDS",
    company: "FactSet",
    close: 306.11,
    target: 317.18,
    forwardPE: 14.05,
    analysts: 17,
    rating: "Hold",
    history: "https://stockanalysis.com/stocks/fds/history/",
    consensus: "https://finance.yahoo.com/quote/FDS/analysis",
    filing: "https://www.sec.gov/Archives/edgar/data/1013237/000162828026079909/fds-20261216.htm",
    style: "Hidden gem",
    score: 60,
    setup: "FactSet’s December 17 results showed higher organic revenue and cash from operations than a year earlier, while management kept its fiscal 2027 outlook unchanged.",
    bullCase: "If recurring subscriptions keep growing and operating cash follows, the earnings improvement does not depend solely on a lower share count.",
    bearCase: "A smaller share count helped lift earnings per share this quarter. Softer renewals would make that headline less useful as a measure of demand.",
    invalidation: "At the next quarterly report, FactSet cuts its forecast for organic subscription-value growth or reports that growth in subscriptions is no longer translating into higher operating cash."
  },
  {
    ticker: "FLEX",
    company: "Flex",
    close: 84.53,
    target: 142.45,
    forwardPE: 10.58,
    analysts: 11,
    rating: "Strong Buy",
    history: "https://stockanalysis.com/stocks/flex/history/",
    consensus: "https://finance.yahoo.com/quote/FLEX/analysis",
    filing: "https://www.sec.gov/Archives/edgar/data/866374/000119312526502212/d177782d8k.htm",
    style: "Second-order play",
    score: 58,
    setup: "Flex’s December 18 presentation put power, cooling and computing hardware inside the planned Axiom spin-off, making it possible to assess the data-center supplier separately from the rest of Flex.",
    bullCase: "Axiom can sell more equipment per installation if customers buy power and cooling alongside computing hardware.",
    bearCase: "Customer delays can leave manufacturing capacity underused. New overhead or debt could also absorb cash that looks available today.",
    invalidation: "At the next separation filing, stand-alone financials show that the business cannot fund planned investment and service its proposed debt from operating cash."
  },
  {
    ticker: "CEG",
    company: "Constellation Energy",
    close: 279.81,
    target: 334.45,
    forwardPE: 20.91,
    analysts: 24,
    rating: "Buy",
    history: "https://stockanalysis.com/stocks/ceg/history/",
    consensus: "https://finance.yahoo.com/quote/CEG/analysis",
    filing: "https://www.sec.gov/Archives/edgar/data/1868275/000186827526000134/ceg-20261222.htm",
    style: "Catalyst play",
    score: 54,
    setup: "Constellation cleared all its PJM plants for the planning year starting in June 2029. The investment question is how much of the award it keeps after the nuclear tax-credit calculation.",
    bullCase: "A clear bridge from auction payments to net earnings would make the contribution easier to assess without assuming stronger electricity sales.",
    bearCase: "A lower tax credit can absorb some of the benefit, and the award does not pay out in the near term.",
    invalidation: "At the next earnings update that breaks out the auction’s effect, management shows the tax-credit offset leaves little or no incremental net benefit."
  }
] as const

export const SAMPLE_WATCHLIST = [
  {
    ticker: "CI",
    company: "The Cigna Group",
    close: 261.59,
    target: 342.24,
    forwardPE: 7.87,
    analysts: 25,
    rating: "Buy",
    history: "https://stockanalysis.com/stocks/ci/history/",
    consensus: "https://finance.yahoo.com/quote/CI/analysis",
    filing: "https://www.sec.gov/Archives/edgar/data/1739940/000114036126047735/ci-20261211.htm",
    setup: "Cigna said on December 11 that it expected to reaffirm its full-year adjusted operating income outlook. Buybacks can lift earnings per share even when profits are flat.",
    trigger: "Compare full-year adjusted operating income with the December outlook. Look for growth in total operating income alongside any improvement per share.",
    invalidation: "If a lower share count accounts for the entire gain per share, the case for stronger underlying earnings falls apart."
  },
  {
    ticker: "VST",
    company: "Vistra",
    close: 148.22,
    target: 198.92,
    forwardPE: 15.07,
    analysts: 23,
    rating: "Strong Buy",
    history: "https://stockanalysis.com/stocks/vst/history/",
    consensus: "https://finance.yahoo.com/quote/VST/analysis",
    filing: "https://www.sec.gov/Archives/edgar/data/1692819/000114036126049274/ef20088413_8k.htm",
    setup: "Vistra secured capacity payments in PJM’s 2029–30 auction. The key question is how much revenue management already assumed in its forecast.",
    trigger: "Look for management to quantify the change in expected 2029–30 profit at the next earnings or investor update.",
    invalidation: "If the award was already in the forecast, the auction gives us little reason to raise profit expectations."
  }
] as const

export const SAMPLE_CATALYSTS = [
  {
    title: "Chip exports",
    summary: "Nvidia warns that export controls can also affect how customers use its chips. Watch whether new rules restrict services for existing equipment as well as future shipments.",
    url: "https://www.sec.gov/Archives/edgar/data/1045810/000104581026000101/nvda-20261025.htm",
    source: "Nvidia filing"
  },
  {
    title: "Power contracts",
    summary: "PJM pays generators to be available when the grid needs them. Compare Vistra’s forecast with Constellation’s after-tax estimate to see how much each stands to keep.",
    url: "https://www.sec.gov/Archives/edgar/data/1868275/000186827526000134/ceg-20261222.htm",
    source: "Constellation filing"
  },
  {
    title: "Steel margins",
    summary: "Steel Dynamics expects lower shipments but higher quarterly profit. Steel prices rose faster than scrap costs. Watch whether that gap holds as mills return from maintenance.",
    url: "https://www.sec.gov/Archives/edgar/data/1022671/000110465926138146/tm2632135d1_8k.htm",
    source: "Steel Dynamics filing"
  }
] as const

export const SAMPLE_STORIES = [
  {
    title: "Anthropic finds agents do more research work, but people still choose what ships",
    url: "https://www.anthropic.com/research/ai-changing-ai-research",
    source: "Anthropic",
    summary: "Anthropic’s internal study found agents doing more coding and experiment analysis. People still set priorities and decide what to release. The productivity measure worth watching is how many experiments pass review per team, beyond the number started."
  },
  {
    title: "Google DeepMind tests a safeguard that checks agent actions before they run",
    url: "https://deepmind.google/blog/bringing-real-time-security-oversight-to-ai-agents/",
    source: "Google DeepMind",
    summary: "Google DeepMind combined software rules with selective model review to catch unsafe actions. Its internal tests found few interruptions to routine work. Watch whether that holds when teams use unfamiliar tools."
  }
] as const

export const SAMPLE_CALENDAR = [
  {
    time: "Dec 23 · 8:30 a.m.",
    title: "Inflation, GDP and durable goods",
    summary: "Watch monthly core PCE inflation alongside household spending. Check durable goods orders excluding transportation to see how much aircraft and autos drove the headline.",
    sources: [
      {
        label: "BEA",
        url: "https://www.bea.gov/news/schedule/full"
      },
      {
        label: "Census",
        url: "https://www.census.gov/economic-indicators/calendar-listview-2026.html"
      }
    ]
  },
  {
    time: "Dec 23 · 10 a.m.",
    title: "New-home sales",
    summary: "Compare November sales with the number of homes available. Slower sales with rising inventory would point to softer demand.",
    sources: [
      {
        label: "Census",
        url: "https://www.census.gov/construction/soc/schedule.html"
      }
    ]
  },
  {
    time: "Dec 24 · 1 p.m.",
    title: "Early close",
    summary: "NYSE equities close early on Christmas Eve and stay closed December 25. Check which moves hold when trading resumes.",
    sources: [
      {
        label: "NYSE",
        url: "https://www.nyse.com/trade/hours-calendars"
      }
    ]
  },
  {
    time: "Dec 30 · 2 p.m.",
    title: "Fed minutes",
    summary: "Look for what would persuade officials to raise rates again. Is the bigger concern persistent inflation or strong demand?",
    sources: [
      {
        label: "Federal Reserve",
        url: "https://www.federalreserve.gov/newsevents/2026-December.htm"
      }
    ]
  }
] as const
