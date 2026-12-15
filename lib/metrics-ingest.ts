import { createHash, timingSafeEqual } from "node:crypto"
import { prepareMetricSnapshot, type PreparedMetric } from "./metrics"

const maxBytes = 512 * 1024
const digest = (value: string) => createHash("sha256").update(value).digest()
const reply = (data: object, status: number) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } })

export interface MetricUpsert {
  metric: PreparedMetric["metric"]
  as_of: string
  payload: PreparedMetric["payload"]
}

interface IngestDependencies {
  secret: string | undefined
  otherSecrets?: (string | undefined)[]
  now: () => Date
  upsert: (row: MetricUpsert) => Promise<void>
}

async function readBody(request: Request): Promise<string | null> {
  const reader = request.body?.getReader()
  if (!reader) return ""
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks, size).toString("utf8")
}

export async function ingestMetricSnapshot(request: Request, deps: IngestDependencies): Promise<Response> {
  const expected = deps.secret?.trim()
  if (!expected || expected.length < 32) return reply({ error: "Publisher is not configured" }, 503)
  const reused = (deps.otherSecrets ?? []).some((secret) => secret?.trim() && secret.trim() === expected)
  if (reused) return reply({ error: "Publisher is not configured" }, 503)
  const bearer = request.headers.get("authorization") ?? ""
  if (!timingSafeEqual(digest(bearer), digest(`Bearer ${expected}`))) return reply({ error: "Unauthorized" }, 401)
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply({ error: "Expected application/json" }, 415)
  }

  let body: unknown
  try {
    const raw = await readBody(request)
    if (raw === null) return reply({ error: "Snapshot is too large" }, 413)
    body = JSON.parse(raw)
  } catch {
    return reply({ error: "Invalid JSON" }, 400)
  }

  const prepared = prepareMetricSnapshot(body)
  if (!prepared.ok) {
    console.error("Invalid metric snapshot", prepared.issues)
    return reply({ error: "Invalid metric snapshot" }, 422)
  }
  const asOfMs = Date.parse(prepared.value.asOf)
  if (!Number.isFinite(asOfMs) || asOfMs > deps.now().getTime() + 60_000) {
    return reply({ error: "Invalid metric snapshot" }, 422)
  }

  try {
    await deps.upsert({
      metric: prepared.value.metric,
      as_of: prepared.value.asOf,
      payload: prepared.value.payload,
    })
  } catch {
    console.error("Metric snapshot storage unavailable")
    return reply({ error: "Snapshot storage unavailable" }, 503)
  }

  return reply({
    metric: prepared.value.metric,
    asOf: prepared.value.asOf,
    status: "saved",
    droppedKeys: prepared.value.droppedKeys,
  }, 200)
}
