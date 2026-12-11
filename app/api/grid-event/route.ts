import { isGridPageEnabled } from "@/lib/grid-flag"
import { requestContext, visitorIdForRequest } from "@/lib/grid-request"
import { sameOriginPost } from "@/lib/grid-shared"
import { createSupabaseGridStore } from "@/lib/grid-store"
import {
  GRID_VIEW_LIMIT,
  GRID_WAITLIST_WINDOW_MS,
  createMemoryRateLimiter,
  gridResponse,
  handleGridEvent,
} from "@/lib/grid-waitlist"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const limiter = createMemoryRateLimiter(GRID_VIEW_LIMIT, GRID_WAITLIST_WINDOW_MS)

export async function POST(request: Request) {
  const enabled = isGridPageEnabled(process.env)
  if (!enabled) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } })
  if (!sameOriginPost(request)) {
    return Response.json({ error: "Invalid input" }, { status: 403, headers: { "Cache-Control": "private, no-store" } })
  }
  const raw = await request.text()
  const visitorId = await visitorIdForRequest(request)
  const result = await handleGridEvent(requestContext(request, raw, visitorId), {
    enabled,
    salt: process.env.GRID_HASH_SALT ?? "",
    now: Date.now(),
    limiter,
    store: createSupabaseGridStore(),
  })
  return gridResponse(result)
}
