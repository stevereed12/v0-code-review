import { createAdminClient } from "@/lib/supabase/admin"
import { ingestMorningEdition } from "@/lib/morning-ingest"

import { verifyPublishedEdition } from "@/lib/morning-readback"

export const runtime = "nodejs"

export async function POST(request: Request) {
  return ingestMorningEdition(request, {
    secret: process.env.WHITE80_MORNING_PUBLISH_SECRET,
    now: () => new Date(),
    insert: async (row) => {
      const { error } = await createAdminClient().from("white80_morning_editions").insert(row)
      if (error?.code === "23505") return "conflict"
      if (error) throw error
      return "created"
    },
    existingHash: async (editionId) => {
      const { data, error } = await createAdminClient().from("white80_morning_editions").select("content_sha256")
        .eq("edition_id", editionId).maybeSingle()
      if (error) throw error
      return data?.content_sha256 as string | undefined
    },
  })
}

// Dedicated read-only verb. Older deployments reject it instead of inserting.
export async function PUT(request: Request) {
  return ingestMorningEdition(request, {
    secret: process.env.WHITE80_MORNING_PUBLISH_SECRET,
    now: () => new Date(),
    insert: async () => { throw Error("Validation does not insert") },
    existingHash: async () => { throw Error("Validation does not read editions") },
  }, {validateOnly:true})
}

export async function GET(request: Request) {
  return verifyPublishedEdition(request, {
    secret: process.env.WHITE80_MORNING_PUBLISH_SECRET,
    read: async (id) => {
      const { data, error } = await createAdminClient().from("white80_morning_editions").select("content").eq("edition_id", id).maybeSingle()
      if (error) throw error
      return data?.content ?? null
    },
  })
}
