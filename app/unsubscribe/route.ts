import { createAdminClient } from "@/lib/supabase/admin"
import { handleUnsubscribe, optOutSubscriberEmail, type OptOutPatch } from "@/lib/unsubscribe"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function admin() {
  return createAdminClient()
}

async function suppress(email: string, source: "unsubscribe" | "one-click") {
  const { error } = await admin().from("email_suppressions").upsert(
    { email, source, suppressed_at: new Date().toISOString() },
    { onConflict: "email" },
  )
  if (error) throw error
}

function deps() {
  return {
    secret: process.env.WHITE80_UNSUBSCRIBE_SECRET,
    now: () => new Date(),
    isSuppressed: async (email: string) => {
      const { data, error } = await admin().from("email_suppressions").select("email").eq("email", email).maybeSingle()
      if (error) throw error
      return !!data
    },
    suppress,
    optOutSubscriber: optOut,
  }
}

export async function GET(request: Request) {
  return handleUnsubscribe(request, deps())
}

export async function POST(request: Request) {
  return handleUnsubscribe(request, deps())
}

async function optOut(email: string, at: string) {
  const client = admin()
  await optOutSubscriberEmail(email, at, {
    async updateNewsletter(address: string, patch: OptOutPatch) {
      const { data, error } = await client.from("newsletter_subscribers").update(patch).eq("email", address).select("user_id")
      if (error) throw error
      return (data ?? []) as Array<{ user_id: string | null }>
    },
    async updateProfiles(userIds: string[], patch: OptOutPatch) {
      const { error } = await client.from("profiles").update(patch).in("id", userIds)
      if (error) throw error
    },
  })
}
