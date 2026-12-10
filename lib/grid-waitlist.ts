import { createHash } from "node:crypto"
import {
  GRID_CONSENT_TEXT,
  GRID_CONSENT_VERSION,
  type GridUtm,
  isVisitorId,
  normalizeEmail,
  readTickers,
  readWouldPay,
  utmColumns,
  utmFromParams,
} from "./grid-shared"

export type GridSignupInsert = {
  email: string
  consent: true
  consent_text: string
  consent_text_version: string
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  utm_content: string | null
  ref: string | null
  user_agent_hash: string
  ip_hash: string
}

export type GridReservePatch = {
  reserved_at: string
  would_pay: string | null
  tickers: string | null
}

export type GridEventName = "grid_view" | "grid_sample_view" | "grid_signup" | "grid_reserve"

export type GridEventInsert = {
  event: GridEventName
  path: "/grid" | "/grid/sample"
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  utm_content: string | null
  ref: string | null
  visitor_id: string | null
  referrer_host: string | null
  email_hash: string | null
  would_pay: string | null
}

export type GridStore = {
  insertSignup(row: GridSignupInsert): Promise<"inserted" | "exists">
  reserve(email: string, patch: GridReservePatch): Promise<"updated" | "missing">
  insertEvent(event: GridEventInsert): Promise<void>
}

export type GridResult = {
  status: number
  json: Record<string, unknown> | null
  headers?: Record<string, string>
}

export type RateLimiter = {
  /** True when this caller is over the limit and the request must be rejected. */
  limited(key: string, now: number): boolean
}

export function createMemoryRateLimiter(limit: number, windowMs: number): RateLimiter {
  const hits = new Map<string, number[]>()
  return {
    limited(key, now) {
      const start = now - windowMs
      const recent = (hits.get(key) ?? []).filter((time) => time > start)
      if (recent.length >= limit) {
        hits.set(key, recent)
        return true
      }
      recent.push(now)
      hits.set(key, recent)
      return false
    },
  }
}

export function saltedHash(value: string, salt: string): string | null {
  if (!salt) return null
  return createHash("sha256").update(`${salt}\0${value}`).digest("hex")
}

export function rateLimitKey(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt || "grid-rate"}\0${ip || "unknown"}`).digest("hex")
}

const BODY_LIMIT = 4096
const HOUR_MS = 60 * 60 * 1000
export const GRID_WAITLIST_LIMIT = 5
export const GRID_WAITLIST_WINDOW_MS = HOUR_MS
export const GRID_VIEW_LIMIT = 120

export type GridHandlerDeps = {
  enabled: boolean
  salt: string
  now: number
  limiter: RateLimiter
  store: GridStore
  addContact?: (email: string) => Promise<void>
}

export type GridRequestContext = {
  raw: string
  ip: string
  userAgent: string
  visitorId: string | null
  referrerHost: string | null
}

function invalid(status: number, error: string, headers?: Record<string, string>): GridResult {
  return { status, json: { error }, headers }
}

function parseObject(raw: string): { ok: true; body: Record<string, unknown> } | { ok: false } {
  if (raw.length > BODY_LIMIT) return { ok: false }
  try {
    const body = JSON.parse(raw) as unknown
    if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false }
    return { ok: true, body: body as Record<string, unknown> }
  } catch {
    return { ok: false }
  }
}

function isHoneypot(body: Record<string, unknown>): boolean {
  if (!("company" in body) || body.company == null) return false
  if (typeof body.company === "string") return body.company.trim().length > 0
  return true
}

function utmFromBody(body: Record<string, unknown>): GridUtm {
  return utmFromParams((key) => (typeof body[key] === "string" ? (body[key] as string) : null))
}

function visitor(value: string | null): string | null {
  return isVisitorId(value) ? value : null
}

export function gridResponse(result: GridResult): Response {
  const headers = new Headers(result.headers)
  headers.set("Cache-Control", "private, no-store")
  if (result.json === null) return new Response(null, { status: result.status, headers })
  return Response.json(result.json, { status: result.status, headers })
}

export async function handleGridWaitlist(input: GridRequestContext, deps: GridHandlerDeps): Promise<GridResult> {
  if (!deps.enabled) return { status: 404, json: null }

  const parsed = parseObject(input.raw)
  if (!parsed.ok) return invalid(400, "Invalid input")
  if (isHoneypot(parsed.body)) return { status: 200, json: { ok: true } }

  if (deps.limiter.limited(rateLimitKey(input.ip, deps.salt), deps.now)) {
    return invalid(429, "Too many requests", { "Retry-After": "3600" })
  }

  const email = normalizeEmail(parsed.body.email)
  const kind = parsed.body.kind
  if (!email || (kind !== "signup" && kind !== "reserve")) return invalid(400, "Invalid input")
  if (kind === "signup" && parsed.body.consent !== true) return invalid(400, "Invalid input")

  let wouldPay: string | null = null
  let tickers: string | null = null
  if (kind === "reserve") {
    const pay = readWouldPay(parsed.body.would_pay)
    if (!pay.ok) return invalid(400, "Invalid input")
    if (parsed.body.tickers != null && typeof parsed.body.tickers !== "string") return invalid(400, "Invalid input")
    wouldPay = pay.value
    tickers = readTickers(typeof parsed.body.tickers === "string" ? parsed.body.tickers : null)
  }

  const ipHash = saltedHash(input.ip || "unknown", deps.salt)
  const userAgentHash = saltedHash((input.userAgent || "unknown").slice(0, 300), deps.salt)
  const emailHash = saltedHash(email, deps.salt)
  if (!ipHash || !userAgentHash || !emailHash) return invalid(503, "Waitlist storage is unavailable")

  const utm = utmColumns(utmFromBody(parsed.body))
  const attribution = {
    visitor_id: visitor(input.visitorId),
    referrer_host: input.referrerHost,
    email_hash: emailHash,
    ...utm,
  }

  try {
    if (kind === "signup") {
      const result = await deps.store.insertSignup({
        email,
        consent: true,
        consent_text: GRID_CONSENT_TEXT,
        consent_text_version: GRID_CONSENT_VERSION,
        ...utm,
        user_agent_hash: userAgentHash,
        ip_hash: ipHash,
      })
      if (result === "inserted") {
        try {
          await deps.store.insertEvent({
            event: "grid_signup",
            path: "/grid",
            would_pay: null,
            ...attribution,
          })
        } catch {
          console.error("Grid signup event was not recorded")
        }
        if (deps.addContact) {
          try {
            await deps.addContact(email)
          } catch {
            console.error("Grid Resend audience sync failed")
          }
        }
      }
      return { status: 200, json: { ok: true } }
    }

    const reserved = await deps.store.reserve(email, {
      reserved_at: new Date(deps.now).toISOString(),
      would_pay: wouldPay,
      tickers,
    })
    if (reserved === "missing") return invalid(400, "Invalid input")
    try {
      await deps.store.insertEvent({
        event: "grid_reserve",
        path: "/grid",
        would_pay: wouldPay,
        ...attribution,
      })
    } catch {
      console.error("Grid reserve event was not recorded")
    }
    return { status: 200, json: { ok: true } }
  } catch {
    console.error("Grid waitlist storage failed")
    return invalid(503, "Waitlist storage is unavailable")
  }
}

const CLIENT_EVENTS = new Set(["grid_view", "grid_sample_view", "grid_signup", "grid_reserve"])

export async function handleGridEvent(input: GridRequestContext, deps: GridHandlerDeps): Promise<GridResult> {
  if (!deps.enabled) return { status: 404, json: null }
  const parsed = parseObject(input.raw)
  if (!parsed.ok) return invalid(400, "Invalid input")
  const event = parsed.body.event
  if (typeof event !== "string" || !CLIENT_EVENTS.has(event)) return invalid(400, "Invalid input")
  // Signup and reserve are stored by the waitlist handler, which is the source of truth.
  // The page still beacons them; accepting the beacon avoids a second row.
  if (event !== "grid_view") return { status: 200, json: { ok: true } }

  if (deps.limiter.limited(rateLimitKey(input.ip, deps.salt), deps.now)) {
    return invalid(429, "Too many requests", { "Retry-After": "3600" })
  }

  try {
    await deps.store.insertEvent({
      event: "grid_view",
      path: "/grid",
      ...utmColumns(utmFromBody(parsed.body)),
      visitor_id: visitor(input.visitorId),
      referrer_host: input.referrerHost,
      email_hash: null,
      would_pay: null,
    })
  } catch {
    console.error("Grid view was not recorded")
    return invalid(503, "Waitlist storage is unavailable")
  }
  return { status: 200, json: { ok: true } }
}
