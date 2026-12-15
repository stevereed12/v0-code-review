import "server-only"
import { presentPegBoard, presentRocketScout, type Presented } from "./metrics"
import type { PegBoardView, RocketScoutView } from "./metrics-view"

type SnapshotQuery = {
  from: (table: string) => any
}

async function readPayload(supabase: SnapshotQuery, metric: "peg_board" | "rocket_scout") {
  const { data, error } = await supabase.from("metric_snapshots").select("as_of,payload").eq("metric", metric).maybeSingle()
  if (error) throw new Error("Could not read the saved metric snapshot")
  if (!data) return null
  const asOf = typeof data.as_of === "string" ? data.as_of : new Date(data.as_of).toISOString()
  return { asOf, payload: data.payload }
}

export async function loadPegBoard(supabase: SnapshotQuery): Promise<Presented<PegBoardView> | { status: "empty" }> {
  const row = await readPayload(supabase, "peg_board")
  if (!row) return { status: "empty" }
  return presentPegBoard(row.asOf, row.payload)
}

export async function loadRocketScout(supabase: SnapshotQuery, now = new Date()): Promise<Presented<RocketScoutView> | { status: "empty" }> {
  const row = await readPayload(supabase, "rocket_scout")
  if (!row) return { status: "empty" }
  return presentRocketScout(row.asOf, row.payload, now)
}
