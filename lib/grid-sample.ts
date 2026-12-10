import "server-only"
import { cookies, headers } from "next/headers"
import { createSupabaseGridStore } from "@/lib/grid-store"
import { GRID_UTM_COOKIE, GRID_VISITOR_COOKIE, isVisitorId, readUtmCookie, referrerHostFrom, utmColumns } from "@/lib/grid-shared"

export async function recordGridSampleView(): Promise<void> {
  try {
    const headerStore = await headers()
    const jar = await cookies()
    const visitorHeader = headerStore.get("x-grid-visitor")
    const visitorCookie = jar.get(GRID_VISITOR_COOKIE)?.value
    const visitorId = isVisitorId(visitorHeader) ? visitorHeader : isVisitorId(visitorCookie) ? visitorCookie : null
    const utm = readUtmCookie(headerStore.get("x-grid-utm") || jar.get(GRID_UTM_COOKIE)?.value)
    await createSupabaseGridStore().insertEvent({
      event: "grid_sample_view",
      path: "/grid/sample",
      ...utmColumns(utm),
      visitor_id: visitorId,
      referrer_host: referrerHostFrom(headerStore.get("referer")),
      email_hash: null,
      would_pay: null,
    })
  } catch {
    console.error("Grid sample view was not recorded")
  }
}
