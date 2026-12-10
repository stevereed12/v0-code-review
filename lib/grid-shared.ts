// Shared by the hidden Grid waitlist pages and the Node tests.
// No server-only imports: the waitlist form imports this from the client.

export const GRID_ROBOTS_META = "noindex,nofollow,noarchive"
export const GRID_ROBOTS_HEADER = "noindex, nofollow, noarchive"
export const GRID_VISITOR_COOKIE = "grid_vid"
export const GRID_UTM_COOKIE = "grid_utm"
export const GRID_VISITOR_MAX_AGE = 60 * 60 * 24 * 30
export const GRID_CONSENT_VERSION = "2026-12-10"
export const GRID_CONSENT_TEXT =
  "Email me the sample issue and launch updates about the Grid & Compute Brief. I can unsubscribe at any time. [CONFIRM: privacy policy link]"

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "ref"] as const
export type UtmKey = (typeof UTM_KEYS)[number]
export type GridUtm = Record<UtmKey, string>

export const WOULD_PAY = [
  "Nothing, I'd read it free",
  "Up to $19",
  "$20-40",
  "$40+",
] as const

const UTM_VALUE = /^[A-Za-z0-9._~+:@-]{1,80}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VISITOR_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function emptyUtm(): GridUtm {
  return { utm_source: "", utm_medium: "", utm_campaign: "", utm_content: "", ref: "" }
}

export function sanitizeUtmValue(value: unknown): string {
  if (typeof value !== "string") return ""
  const clean = value.trim()
  return UTM_VALUE.test(clean) ? clean : ""
}

/** Current non-empty params win; otherwise keep what was stored on the last visit. */
export function rememberUtm(current: Partial<GridUtm> | null | undefined, stored: Partial<GridUtm> | null | undefined): GridUtm {
  const out = emptyUtm()
  for (const key of UTM_KEYS) {
    out[key] = sanitizeUtmValue(current?.[key]) || sanitizeUtmValue(stored?.[key])
  }
  return out
}

export function utmFromParams(get: (key: string) => string | null): GridUtm {
  const current = emptyUtm()
  for (const key of UTM_KEYS) current[key] = get(key) ?? ""
  return rememberUtm(current, emptyUtm())
}

/** Cookie-safe encoding. Percent-encoding gets encoded again by Set-Cookie, so this is base64url. */
export function encodeUtmCookie(utm: GridUtm): string {
  return btoa(JSON.stringify(utm)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")
}

export function readUtmCookie(value: string | null | undefined): GridUtm {
  if (!value) return emptyUtm()
  try {
    const json = value.includes("%")
      ? decodeURIComponent(value)
      : atob(value.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (value.length % 4)) % 4))
    const parsed = JSON.parse(json) as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return emptyUtm()
    return rememberUtm(parsed as Partial<GridUtm>, emptyUtm())
  } catch {
    return emptyUtm()
  }
}

export function hasUtm(utm: GridUtm): boolean {
  return UTM_KEYS.some((key) => utm[key] !== "")
}

export function utmColumns(utm: GridUtm): {
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  utm_content: string | null
  ref: string | null
} {
  return {
    utm_source: utm.utm_source || null,
    utm_medium: utm.utm_medium || null,
    utm_campaign: utm.utm_campaign || null,
    utm_content: utm.utm_content || null,
    ref: utm.ref || null,
  }
}

export function isGridFamilyPath(pathname: string): boolean {
  return pathname === "/grid" || pathname.startsWith("/grid/")
}

export function isVisitorId(value: string | null | undefined): value is string {
  return typeof value === "string" && VISITOR_ID.test(value)
}

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null
  const email = value.trim().toLowerCase()
  if (email.length > 254 || !EMAIL.test(email)) return null
  return email
}

export function readWouldPay(value: unknown): { ok: true; value: string | null } | { ok: false } {
  if (value == null || value === "") return { ok: true, value: null }
  if (typeof value !== "string") return { ok: false }
  const trimmed = value.trim()
  if (!trimmed) return { ok: true, value: null }
  if (!(WOULD_PAY as readonly string[]).includes(trimmed)) return { ok: false }
  return { ok: true, value: trimmed }
}

export function readTickers(value: unknown): string | null {
  if (typeof value !== "string") return null
  const clean = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80)
  return clean || null
}

export function referrerHostFrom(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol !== "http:" && url.protocol !== "https:") return null
    const host = url.hostname.toLowerCase()
    if (!host || host.length > 253 || !/^[a-z0-9.-]+$/.test(host)) return null
    return host
  } catch {
    return null
  }
}

export function clientIpFrom(get: (name: string) => string | null): string {
  const forwarded = get("x-forwarded-for")?.split(",")[0]?.trim() ?? ""
  const candidate = forwarded || get("x-real-ip")?.trim() || ""
  if (!candidate || candidate.length > 64 || !/^[A-Za-z0-9.:]+$/.test(candidate)) return "unknown"
  return candidate
}

export function requestIsSecure(get: (name: string) => string | null, url: string): boolean {
  const forwarded = get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase()
  if (forwarded === "https") return true
  if (forwarded === "http") return false
  try {
    return new URL(url).protocol === "https:"
  } catch {
    return false
  }
}

export function gridCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: GRID_VISITOR_MAX_AGE,
    secure,
  }
}

export function sameOriginPost(request: { headers: { get(name: string): string | null } }): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false
  const origin = request.headers.get("origin")
  if (!origin) return true
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host")
  try {
    return !!host && new URL(origin).host === host
  } catch {
    return false
  }
}
