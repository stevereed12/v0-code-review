import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import type { GridEventInsert, GridReservePatch, GridSignupInsert, GridStore } from "@/lib/grid-waitlist"

function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505"
}

export function createSupabaseGridStore(): GridStore {
  return {
    async insertSignup(row: GridSignupInsert) {
      const { error } = await createAdminClient().from("grid_waitlist").insert({
        email: row.email,
        consent: row.consent,
        consent_text: row.consent_text,
        consent_text_version: row.consent_text_version,
        utm_source: row.utm_source,
        utm_medium: row.utm_medium,
        utm_campaign: row.utm_campaign,
        utm_content: row.utm_content,
        ref: row.ref,
        user_agent_hash: row.user_agent_hash,
        ip_hash: row.ip_hash,
      })
      if (!error) return "inserted"
      if (isUniqueViolation(error)) return "exists"
      throw error
    },

    async reserve(email: string, patch: GridReservePatch) {
      const admin = createAdminClient()
      const { data, error: readError } = await admin
        .from("grid_waitlist")
        .select("reserved_at, would_pay, tickers")
        .eq("email", email)
        .maybeSingle()
      if (readError) throw readError
      if (!data) return "missing"
      const { error } = await admin
        .from("grid_waitlist")
        .update({
          reserved: true,
          reserved_at: data.reserved_at ?? patch.reserved_at,
          would_pay: patch.would_pay ?? data.would_pay,
          tickers: patch.tickers ?? data.tickers,
        })
        .eq("email", email)
      if (error) throw error
      return "updated"
    },

    async insertEvent(event: GridEventInsert) {
      const { error } = await createAdminClient().from("grid_events").insert(event)
      if (error) throw error
    },
  }
}
