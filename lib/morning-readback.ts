import { createHash, timingSafeEqual } from "node:crypto"
import { morningEditionSchema } from "./morning-edition"

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]"
  if (value !== null && typeof value === "object") {
    const row = value as Record<string, unknown>
    return "{" + Object.keys(row).sort().map(key => JSON.stringify(key) + ":" + canonicalJson(row[key])).join(",") + "}"
  }
  return JSON.stringify(value) ?? "null"
}
export const canonicalDigest = (value: unknown) => createHash("sha256").update(canonicalJson(value)).digest("hex")
const digest = (s: string) => createHash("sha256").update(s).digest()
const reply = (value: object, status: number) => Response.json(value, { status, headers: { "Cache-Control": "no-store" } })

export async function verifyPublishedEdition(request: Request, deps: {
  secret: string | undefined
  read: (id: string) => Promise<unknown>
}): Promise<Response> {
  const secret = deps.secret?.trim()
  if (!secret || secret.length < 32) return reply({ error: "Publisher is not configured" }, 503)
  if (!timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest("Bearer " + secret))) return reply({ error: "Unauthorized" }, 401)
  const id = new URL(request.url).searchParams.get("editionId")
  if (!id || !/^white80-\d{4}-\d{2}-\d{2}$/.test(id)) return reply({ error: "Invalid edition ID" }, 400)
  try {
    const stored = await deps.read(id)
    if (stored == null) return reply({ error: "Edition not found" }, 404)
    const parsed = morningEditionSchema.safeParse(stored)
    if (!parsed.success || parsed.data.editionId !== id) return reply({ error: "Stored edition is invalid" }, 409)
    return reply({ editionId: id, status: "verified", canonicalSha256: canonicalDigest(stored) }, 200)
  } catch { return reply({ error: "Edition storage unavailable" }, 503) }
}
