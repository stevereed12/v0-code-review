import { createAdminClient } from "@/lib/supabase/admin"
import { ingestMetricSnapshot } from "@/lib/metrics-ingest"

export const runtime = "nodejs"

export async function POST(request: Request) {
  return ingestMetricSnapshot(request, {
    secret: process.env.WHITE80_METRICS_INGEST_SECRET,
    otherSecrets: [process.env.WHITE80_MORNING_PUBLISH_SECRET, process.env.WHITE80_OPS_INGEST_SECRET],
    now: () => new Date(),
    upsert: async (row) => {
      const { error } = await createAdminClient().from("metric_snapshots").upsert(
        { metric: row.metric, as_of: row.as_of, payload: row.payload, updated_at: new Date().toISOString() },
        { onConflict: "metric" },
      )
      if (error) throw error
    },
  })
}
