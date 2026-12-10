import { updateSession } from '@/lib/supabase/middleware'
import { NextResponse, type NextRequest } from 'next/server'
import { gridAccess, isGridPageEnabled } from '@/lib/grid-flag'
import {
  GRID_ROBOTS_HEADER,
  GRID_UTM_COOKIE,
  GRID_VISITOR_COOKIE,
  encodeUtmCookie,
  gridCookieOptions,
  hasUtm,
  isGridFamilyPath,
  isVisitorId,
  readUtmCookie,
  rememberUtm,
  requestIsSecure,
  utmFromParams,
} from '@/lib/grid-shared'

function secureRequest(request: NextRequest): boolean {
  return requestIsSecure((name) => request.headers.get(name), request.url)
}

function stampGridRequest(request: NextRequest): { visitorId: string; freshVisitor: boolean; utmCookie: string; persistUtm: boolean } {
  const current = utmFromParams((key) => request.nextUrl.searchParams.get(key))
  const stored = readUtmCookie(request.cookies.get(GRID_UTM_COOKIE)?.value)
  const utm = rememberUtm(current, stored)
  const utmCookie = encodeUtmCookie(utm)
  let visitorId = request.cookies.get(GRID_VISITOR_COOKIE)?.value
  const freshVisitor = !isVisitorId(visitorId)
  if (freshVisitor || !visitorId) visitorId = crypto.randomUUID()
  if (freshVisitor) request.cookies.set(GRID_VISITOR_COOKIE, visitorId)
  if (hasUtm(utm)) request.cookies.set(GRID_UTM_COOKIE, utmCookie)
  try {
    request.headers.set("x-grid-visitor", visitorId)
    request.headers.set("x-grid-utm", utmCookie)
  } catch {
    // The sample view also reads the request cookies set above.
  }
  return { visitorId, freshVisitor, utmCookie, persistUtm: hasUtm(utm) }
}

export async function middleware(request: NextRequest) {
  if(process.env.WHITE80_UNIFIED_MEMBER_HOME==="1"&&/^\/api\/(brief|catalysts|chart|claude|extract-trades|options|polygon|prices|tier1-scan|vibe)(?:\/|$)/.test(request.nextUrl.pathname)){
    return NextResponse.json({error:"Legacy market and model endpoint retired in unified mode"},{status:410,headers:{"Cache-Control":"no-store"}})
  }

  const access = gridAccess(request.nextUrl.pathname, process.env)
  if (access === "deny") {
    const headers = new Headers({ "Cache-Control": "private, no-store" })
    if (isGridFamilyPath(request.nextUrl.pathname)) headers.set("X-Robots-Tag", GRID_ROBOTS_HEADER)
    return new NextResponse(null, { status: 404, headers })
  }

  if (access === "allow" && isGridFamilyPath(request.nextUrl.pathname) && isGridPageEnabled(process.env)) {
    const stamped = stampGridRequest(request)
    const response = await updateSession(request)
    response.headers.set("X-Robots-Tag", GRID_ROBOTS_HEADER)
    response.headers.set("Cache-Control", "private, no-store")
    const secure = secureRequest(request)
    if (stamped.freshVisitor) {
      response.cookies.set(GRID_VISITOR_COOKIE, stamped.visitorId, gridCookieOptions(secure))
    }
    if (stamped.persistUtm) {
      response.cookies.set(GRID_UTM_COOKIE, stamped.utmCookie, gridCookieOptions(secure))
    }
    return response
  }

  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
