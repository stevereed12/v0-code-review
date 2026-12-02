import { SITE_ORIGIN, readCampaign, readCampaignVisitId } from "@/lib/growth"
import { createAdminClient } from "@/lib/supabase/admin"
import { newsletterCheckoutKey, vercelPreviewOrigins } from "@/lib/newsletter-checkout-config"

export async function POST(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site")
  const origin = request.headers.get("origin")
  const originAllowed = process.env.VERCEL_ENV === "preview"
    ? !!origin && vercelPreviewOrigins().includes(origin) && !!newsletterCheckoutKey()
    : origin === SITE_ORIGIN
  if (!originAllowed || (fetchSite && fetchSite !== "same-origin")) return new Response(null, { status: 403 })
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 })

  let body: Record<string, unknown>
  try {
    const text = await request.text()
    if (text.length > 512) return new Response(null, { status: 413 })
    body = JSON.parse(text)
    if (!body || typeof body !== "object" || Array.isArray(body)) return new Response(null, { status: 400 })
  } catch {
    return new Response(null, { status: 400 })
  }

  const id = readCampaignVisitId(body.id)
  const campaign = readCampaign(key => body[key])
  if (!id || !campaign) return new Response(null, { status: 400 })

  try {
    const { error } = await createAdminClient().from("white80_campaign_visits").upsert(
      { id, source: campaign.utm_source, medium: campaign.utm_medium, campaign: campaign.utm_campaign },
      { onConflict: "id", ignoreDuplicates: true },
    )
    if (error) throw error
    return new Response(null, { status: 204 })
  } catch {
    console.error("White80 acquisition visit storage unavailable")
    return new Response(null, { status: 503 })
  }
}
