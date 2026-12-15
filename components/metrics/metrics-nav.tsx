import Link from "next/link"
import { metricsEnabled } from "@/lib/metrics-view"

export function MetricsNav({ variant = "links" }: { variant?: "links" | "cards" }) {
  if (!metricsEnabled()) return null
  const items = [
    ["/dashboard/peg-board", "Blue-Chip PEG Board", "Forward P/E against 2-year EPS growth, with the Buy list screen."],
    ["/dashboard/rocket-scout", "Rocket Scout", "Ranked board with state, score, velocity, and sub-scores."],
  ] as const
  if (variant === "cards") {
    return items.map(([href, title, body]) => (
      <Link key={href} href={href} className="block rounded-xl border border-border bg-card p-5 hover:border-primary/50">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-foreground/70">{body}</p>
      </Link>
    ))
  }
  return items.map(([href, title]) => (
    <Link key={href} href={href} className="text-primary underline underline-offset-4">{title}</Link>
  ))
}
