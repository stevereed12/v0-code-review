import "server-only"
import { cookies } from "next/headers"
import {
  GRID_VISITOR_COOKIE,
  clientIpFrom,
  gridCookieOptions,
  isVisitorId,
  referrerHostFrom,
  requestIsSecure,
} from "@/lib/grid-shared"

export async function visitorIdForRequest(request: Request): Promise<string> {
  const jar = await cookies()
  const existing = jar.get(GRID_VISITOR_COOKIE)?.value
  if (isVisitorId(existing)) return existing
  const id = crypto.randomUUID()
  const secure = requestIsSecure((name) => request.headers.get(name), request.url)
  jar.set(GRID_VISITOR_COOKIE, id, gridCookieOptions(secure))
  return id
}

export function requestContext(request: Request, raw: string, visitorId: string | null) {
  return {
    raw,
    ip: clientIpFrom((name) => request.headers.get(name)),
    userAgent: request.headers.get("user-agent") ?? "",
    visitorId,
    referrerHost: referrerHostFrom(request.headers.get("referer")),
  }
}
