import { createAdminClient } from "@/lib/supabase/admin"
import { listSuppressions } from "@/lib/unsubscribe"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  return listSuppressions(request, {
    secret: process.env.WHITE80_SUPPRESSION_SECRET,
    list: async () => {
      const { data, error } = await createAdminClient().from("email_suppressions").select("email").order("email", { ascending: true })
      if (error) throw error
      return (data ?? []).map((row) => row.email as string)
    },
  })
}
