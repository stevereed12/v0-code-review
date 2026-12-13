import type { Metadata } from "next"
import { Bug, Shield, Sparkles, Zap } from "lucide-react"
import { PublicShell } from "@/components/newsletter/public-shell"
import { changelogMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = changelogMetadata

const CHANGELOG_ENTRIES = [
  {
    version: "1.2.0",
    date: "January 2025",
    type: "feature" as const,
    title: "Spread Strategy Conversion",
    description: "New spreads view in Signals tab converts single-leg options plays into defined-risk spread strategies including bull/bear verticals and iron condors.",
  },
  {
    version: "1.1.5",
    date: "January 2025",
    type: "improvement" as const,
    title: "Pre-Market Brief Enhancements",
    description: "Improved expiration date accuracy for options plays. Briefs now use validated weekly and monthly expiration dates.",
  },
  {
    version: "1.1.4",
    date: "January 2025",
    type: "fix" as const,
    title: "User Session Management",
    description: "Fixed data persistence issue between user sessions on shared devices. User data is now properly cleared on logout.",
  },
  {
    version: "1.1.3",
    date: "January 2025",
    type: "improvement" as const,
    title: "API Key Management",
    description: "Moved API key configuration into the Settings panel for a cleaner dashboard experience.",
  },
  {
    version: "1.1.0",
    date: "December 2024",
    type: "feature" as const,
    title: "Signal Tracker",
    description: "New portfolio tracking feature to monitor signal performance over time with P&L calculations and outcome tracking.",
  },
  {
    version: "1.0.5",
    date: "December 2024",
    type: "security" as const,
    title: "Enhanced Security",
    description: "Added encrypted storage for API keys and improved session handling for better account security.",
  },
  {
    version: "1.0.0",
    date: "December 2024",
    type: "feature" as const,
    title: "Initial Release",
    description: "White 80 launches with AI-powered signals, multi-tier watchlist, curator analysis, and pre-market briefs.",
  },
]

const TYPE_CONFIG = {
  feature: { icon: Sparkles, label: "Feature" },
  improvement: { icon: Zap, label: "Improvement" },
  fix: { icon: Bug, label: "Fix" },
  security: { icon: Shield, label: "Security" },
}

export default function ChangelogPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 py-16">
        <header className="mb-10">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">White 80</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">Changelog</h1>
          <p className="mt-3 text-muted-foreground">New features, improvements, and fixes.</p>
        </header>

        <div className="space-y-4">
          {CHANGELOG_ENTRIES.map((entry) => {
            const config = TYPE_CONFIG[entry.type]
            const Icon = config.icon

            return (
              <article key={entry.version} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-mono">v{entry.version}</span>
                      <span>{entry.date}</span>
                      <span className="font-mono uppercase tracking-wider">{config.label}</span>
                    </div>
                    <h2 className="mt-2 text-lg font-semibold">{entry.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{entry.description}</p>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </main>
    </PublicShell>
  )
}
