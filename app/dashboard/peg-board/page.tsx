import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PegBoard } from "@/components/metrics/peg-board"
import { loadPegBoard } from "@/lib/metrics-data"
import { metricsEnabled, type PegBoardView } from "@/lib/metrics-view"
import { requireMorningMembership } from "@/lib/morning-edition-data"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Blue-Chip PEG Board | White80",
  robots: { index: false, follow: false },
}

export default async function PegBoardPage() {
  if (!metricsEnabled()) notFound()
  await requireMorningMembership("/dashboard/peg-board")
  const supabase = await createClient()
  let status: "ok" | "empty" | "unavailable" | "invalid" = "unavailable"
  let view: PegBoardView | undefined
  try {
    const loaded = await loadPegBoard(supabase)
    status = loaded.status
    if (loaded.status === "ok") view = loaded.view
  } catch {
    status = "unavailable"
  }
  return <PegBoard status={status} view={view} />
}
