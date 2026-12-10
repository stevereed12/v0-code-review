import { createHash, createHmac, timingSafeEqual } from "node:crypto"

// Same byte layout as the worker in stevereed12/The-White-Papers docs/email-compliance.md.
const TOKEN_CONTEXT = "white80-unsubscribe-v1\n"
const RECIPIENT = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function normalizeRecipient(email: string): string {
  return email.trim().toLowerCase()
}

export function unsubscribeToken(email: string, secret: string): string {
  const normalized = normalizeRecipient(email)
  if (!RECIPIENT.test(normalized)) throw new Error("Invalid recipient")
  const emailPart = Buffer.from(normalized, "utf8").toString("base64url")
  const mac = createHmac("sha256", secret).update(TOKEN_CONTEXT + normalized).digest("base64url")
  return `v1.${emailPart}.${mac}`
}

/** Returns the normalized email, or null when the token was not signed with this secret. */
export function verifyUnsubscribeToken(token: string, secret: string): string | null {
  try {
    const parts = token.split(".")
    if (parts.length !== 3 || parts[0] !== "v1" || !parts[1] || !parts[2]) return null
    const email = Buffer.from(parts[1], "base64url").toString("utf8")
    if (normalizeRecipient(email) !== email || !RECIPIENT.test(email)) return null
    if (Buffer.from(email, "utf8").toString("base64url") !== parts[1]) return null
    const expected = createHmac("sha256", secret).update(TOKEN_CONTEXT + email).digest()
    const actual = Buffer.from(parts[2], "base64url")
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
    return email
  } catch {
    return null
  }
}

export function bearerAuthorized(header: string | null, secret: string | undefined): "ok" | "unconfigured" | "unauthorized" {
  const expected = secret?.trim() ?? ""
  if (expected.length < 32) return "unconfigured"
  const presented = createHash("sha256").update(header ?? "").digest()
  const required = createHash("sha256").update(`Bearer ${expected}`).digest()
  return timingSafeEqual(presented, required) ? "ok" : "unauthorized"
}

export type OptOutPatch = { email_opted_out_at: string }

export interface SubscriberOptOutDb {
  updateNewsletter(email: string, patch: OptOutPatch): Promise<Array<{ user_id: string | null }>>
  updateProfiles(userIds: string[], patch: OptOutPatch): Promise<void>
}

// Marks email preference only. Callers must not pass billing, status, or Stripe columns.
export async function optOutSubscriberEmail(email: string, at: string, db: SubscriberOptOutDb): Promise<void> {
  const patch: OptOutPatch = { email_opted_out_at: at }
  const rows = await db.updateNewsletter(email, patch)
  const ids = [...new Set(rows.map((row) => row.user_id).filter((id): id is string => typeof id === "string" && id.length > 0))]
  if (ids.length) await db.updateProfiles(ids, patch)
}

export interface UnsubscribeDeps {
  secret: string | undefined
  now: () => Date
  isSuppressed: (email: string) => Promise<boolean>
  suppress: (email: string, source: "unsubscribe" | "one-click") => Promise<void>
  optOutSubscriber: (email: string, at: string) => Promise<void>
}

export interface SuppressionListDeps {
  secret: string | undefined
  list: () => Promise<string[]>
}

const noStore = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
}

function html(body: string, status: number): Response {
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Unsubscribe · White80</title></head><body style="margin:0;background:#0a0a0a;color:#f4f0e6;font-family:Georgia,serif"><main style="max-width:36rem;margin:0 auto;padding:3rem 1.25rem"><p style="font-family:ui-monospace,monospace;letter-spacing:.2em;font-size:.75rem;color:#c8ff00">WHITE80</p>${body}<p style="margin-top:2rem"><a href="https://www.white80.io/" style="color:#c8ff00">white80.io</a></p></main></body></html>`
  return new Response(page, { status, headers: { ...noStore, "Content-Type": "text/html; charset=utf-8" } })
}

function text(body: string, status: number): Response {
  return new Response(body, { status, headers: { ...noStore, "Content-Type": "text/plain; charset=utf-8" } })
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!)
}

const invalidCopy = "<h1>This unsubscribe link is not valid</h1><p>Open a White80 brief and use the unsubscribe link at the bottom of that email. If the brief is old, that link still works.</p>"
const unavailableCopy = "<h1>Unsubscribe is temporarily unavailable</h1><p>Please try this link again in a few minutes. Your membership billing is unchanged.</p>"

function confirmCopy(email: string, token: string, already: boolean): string {
  const safe = escapeHtml(email)
  if (already) {
    return `<h1>You are already unsubscribed</h1><p><strong>${safe}</strong> will not receive further White80 brief emails. A paid membership, if you have one, is unchanged.</p>`
  }
  const action = "/unsubscribe?token=" + encodeURIComponent(token)
  return `<h1>Unsubscribe from White80 email</h1><p>This stops the daily brief for <strong>${safe}</strong>. It does not cancel a paid membership or change billing.</p><form method="post" action="${action}"><button type="submit" name="confirm" value="unsubscribe" style="background:#c8ff00;color:#0a0a0a;border:0;padding:.7rem 1rem;font-weight:700;cursor:pointer">Unsubscribe</button></form>`
}

function doneCopy(email: string): string {
  return `<h1>You are unsubscribed</h1><p><strong>${escapeHtml(email)}</strong> will not receive further White80 brief emails. A paid membership, if you have one, is unchanged.</p>`
}

async function remember(email: string, source: "unsubscribe" | "one-click", deps: UnsubscribeDeps): Promise<void> {
  await deps.suppress(email, source)
  await deps.optOutSubscriber(email, deps.now().toISOString())
}

export async function handleUnsubscribe(request: Request, deps: UnsubscribeDeps): Promise<Response> {
  const secret = deps.secret?.trim() ?? ""
  if (secret.length < 32) return html(unavailableCopy, 503)
  const token = new URL(request.url).searchParams.get("token") ?? ""
  const email = token ? verifyUnsubscribeToken(token, secret) : null
  const method = request.method.toUpperCase()

  if (method === "GET") {
    if (!email) return html(invalidCopy, 400)
    try {
      const already = await deps.isSuppressed(email)
      return html(confirmCopy(email, token, already), 200)
    } catch {
      console.error("Unsubscribe lookup failed")
      return html(unavailableCopy, 503)
    }
  }

  if (method === "POST") {
    const params = new URLSearchParams(await request.text())
    const oneClick = params.get("List-Unsubscribe")?.trim() === "One-Click"
    const confirm = params.get("confirm")?.trim() === "unsubscribe"
    if (!email) return oneClick ? text("This unsubscribe link is not valid.", 400) : html(invalidCopy, 400)
    if (!oneClick && !confirm) return text("This unsubscribe link is not valid.", 400)
    try {
      await remember(email, oneClick ? "one-click" : "unsubscribe", deps)
    } catch {
      console.error("Unsubscribe storage failed")
      return oneClick ? text("Unsubscribe is temporarily unavailable.", 503) : html(unavailableCopy, 503)
    }
    return oneClick ? text("Unsubscribed", 200) : html(doneCopy(email), 200)
  }

  return text("Method not allowed.", 405)
}

export async function listSuppressions(request: Request, deps: SuppressionListDeps): Promise<Response> {
  const auth = bearerAuthorized(request.headers.get("authorization"), deps.secret)
  if (auth === "unconfigured") return Response.json({ error: "Suppression list is not configured" }, { status: 503, headers: noStore })
  if (auth === "unauthorized") return Response.json({ error: "Unauthorized" }, { status: 401, headers: noStore })
  try {
    const emails = [...new Set((await deps.list()).map((email) => normalizeRecipient(email)).filter((email) => RECIPIENT.test(email)))].sort()
    return Response.json({ emails }, { status: 200, headers: noStore })
  } catch {
    console.error("Suppression list failed")
    return Response.json({ error: "Suppression list unavailable" }, { status: 503, headers: noStore })
  }
}
