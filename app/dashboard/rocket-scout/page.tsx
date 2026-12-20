import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { RocketScout } from "@/components/metrics/rocket-scout"
import { loadRocketScout } from "@/lib/metrics-data"
import { metricsEnabled, type RocketScoutView } from "@/lib/metrics-view"
import { requireMorningMembership } from "@/lib/morning-edition-data"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Rocket Scout | White80",
  robots: { index: false, follow: false },
}

export default async function RocketScoutPage() {
  if (!metricsEnabled()) notFound()
  await requireMorningMembership("/dashboard/rocket-scout")
  const supabase = await createClient()
  let status: "ok" | "empty" | "unavailable" | "invalid" = "unavailable"
  let view: RocketScoutView | undefined
  try {
    const loaded = await loadRocketScout(supabase)
    status = loaded.status
    if (loaded.status === "ok") view = loaded.view
  } catch {
    status = "unavailable"
  }
  return <RocketScout status={status} view={view} />
}
