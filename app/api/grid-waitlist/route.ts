import { isGridPageEnabled } from "@/lib/grid-flag"
import { addGridWaitlistContact } from "@/lib/grid-resend"
import { requestContext, visitorIdForRequest } from "@/lib/grid-request"
import { sameOriginPost } from "@/lib/grid-shared"
import { createSupabaseGridStore } from "@/lib/grid-store"
import {
  GRID_WAITLIST_LIMIT,
  GRID_WAITLIST_WINDOW_MS,
  createMemoryRateLimiter,
  gridResponse,
  handleGridWaitlist,
} from "@/lib/grid-waitlist"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const limiter = createMemoryRateLimiter(GRID_WAITLIST_LIMIT, GRID_WAITLIST_WINDOW_MS)

export async function POST(request: Request) {
  const enabled = isGridPageEnabled(process.env)
  if (!enabled) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } })
  if (!sameOriginPost(request)) {
    return Response.json({ error: "Invalid input" }, { status: 403, headers: { "Cache-Control": "private, no-store" } })
  }
  const raw = await request.text()
  const visitorId = await visitorIdForRequest(request)
  const result = await handleGridWaitlist(requestContext(request, raw, visitorId), {
    enabled,
    salt: process.env.GRID_HASH_SALT ?? "",
    now: Date.now(),
    limiter,
    store: createSupabaseGridStore(),
    addContact: (email) => addGridWaitlistContact(email, process.env),
  })
  return gridResponse(result)
}
