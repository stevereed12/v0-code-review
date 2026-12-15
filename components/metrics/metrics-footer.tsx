import { METRICS_DISCLAIMER, METRICS_SOURCE } from "@/lib/metrics-view"

export function MetricsFooter() {
  return (
    <footer className="space-y-2 border-t border-border pt-4 text-xs leading-relaxed text-foreground/65">
      <p>{METRICS_DISCLAIMER}</p>
      <p>Data source: {METRICS_SOURCE}</p>
    </footer>
  )
}
