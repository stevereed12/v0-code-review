import { updateSession } from '@/lib/supabase/middleware'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  if(process.env.WHITE80_UNIFIED_MEMBER_HOME==="1"&&/^\/api\/(brief|catalysts|chart|claude|extract-trades|options|polygon|prices|tier1-scan|vibe)(?:\/|$)/.test(request.nextUrl.pathname)){
    return NextResponse.json({error:"Legacy market and model endpoint retired in unified mode"},{status:410,headers:{"Cache-Control":"no-store"}})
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
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
