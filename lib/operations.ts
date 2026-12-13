import { z } from "zod"
import { createHash, timingSafeEqual } from "node:crypto"

export const stages = ["prepare","massive_snapshot","massive_news","nasdaq_calendar","economic_calendar","collect","fmp_extended","fmp_regular","verify","model","save","publish","readback","email"] as const
const count = z.number().int().nonnegative().max(1000000000)
export const metricsSchema = z.object({
  durationMs: count.optional(), editorialWords: count.optional(), catalysts: count.optional(), rotation: count.optional(), signals: count.optional(), attempt: z.number().int().min(1).max(2).optional(),
  missingSections: z.array(z.enum(["research","executive","market","market_pricing","ai","rocket","sec","outlook","podcast","catalysts","rotation","verdict","vibe","signals","depth"])).min(1).max(15).optional(), checked: count.optional(), passed: count.optional(), omitted: count.optional(),
  omittedTickers: z.array(z.string().regex(/^[A-Z][A-Z0-9.-]{0,9}$/)).max(100).optional(),
  quotes: count.optional(), news: count.optional(), earnings: count.optional(), economic: count.optional(),
  inputTokens: count.optional(), outputTokens: count.optional(), cachedInputTokens: count.optional(),
  model: z.string().regex(/^[a-zA-Z0-9._-]{1,100}$/).optional(),
  estimatedUsd: z.number().finite().nonnegative().max(100000).optional(),
  recipients: count.optional(), accepted: count.optional(), failed: count.optional(),
  analysis: z.enum(["narrated","measured_facts_only"]).optional(),
  reason: z.enum(["stage_failed","not_configured","no_saved_edition","benchmark_failed","facts_only","reused","subscriber_lookup_failed","provider_failed","digest_mismatch","quality_failed"]).optional(),
}).strict().refine(m => (m.cachedInputTokens === undefined || m.inputTokens !== undefined && m.cachedInputTokens <= m.inputTokens) &&
  (m.estimatedUsd === undefined || m.inputTokens !== undefined && m.outputTokens !== undefined && !!m.model) &&
  (m.checked === undefined || m.passed !== undefined && m.omitted !== undefined && m.checked === m.passed + m.omitted) &&
  (m.recipients === undefined || m.accepted !== undefined && m.failed !== undefined && m.recipients === m.accepted + m.failed))
export const eventSchema = z.object({
  eventId: z.string().uuid(), runId: z.string().uuid(),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s => {
    const d = new Date(s+"T12:00:00Z"); return Number.isFinite(+d) && d.toISOString().slice(0,10) === s
  }),
  mode: z.enum(["shadow","unified"]), stage: z.enum(stages),
  status: z.enum(["started","ok","degraded","failed","skipped"]),
  occurredAt: z.string().datetime(), metrics: metricsSchema,
}).strict()
export type OpsEvent = z.infer<typeof eventSchema>
export const isOpsAdmin = (userId: string | undefined, allowlist: string | undefined) =>
  !!userId && /^[0-9a-f-]{36}$/i.test(userId) && (allowlist ?? "").split(",").map(s => s.trim().toLowerCase()).includes(userId.toLowerCase())

const digest = (s: string) => createHash("sha256").update(s).digest()
const reply = (body: object, status: number) => Response.json(body,{status,headers:{"Cache-Control":"no-store"}})
export async function ingestOps(request: Request, deps: { secret: string | undefined; now: () => Date; insert: (event: OpsEvent) => Promise<void> }) {
  const secret = deps.secret?.trim()
  if (!secret || secret.length < 32) return reply({error:"Not configured"},503)
  if (!timingSafeEqual(digest(request.headers.get("authorization") ?? ""),digest("Bearer "+secret))) return reply({error:"Unauthorized"},401)
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply({error:"Expected JSON"},415)
  let value: unknown
  try {
    const reader = request.body?.getReader()
    if (!reader) return reply({error:"Missing body"},400)
    const chunks: Uint8Array[] = []; let size = 0
    for (;;) { const {done,value:chunk}=await reader.read(); if(done) break; size+=chunk.byteLength
      if(size>16384){await reader.cancel();return reply({error:"Too large"},413)} chunks.push(chunk) }
    value=JSON.parse(Buffer.concat(chunks,size).toString("utf8"))
  } catch { return reply({error:"Invalid JSON"},400) }
  const p=eventSchema.safeParse(value)
  if(!p.success || Date.parse(p.data.occurredAt)>+deps.now()+60000) return reply({error:"Invalid event"},422)
  try { await deps.insert(p.data); return reply({eventId:p.data.eventId,status:"recorded"},200) }
  catch { return reply({error:"Storage unavailable"},503) }
}
export function summarizeOps(events: OpsEvent[]) {
  const ordered=[...events].sort((a,b)=>a.occurredAt.localeCompare(b.occurredAt))
  const latest = new Map<OpsEvent["stage"],OpsEvent>()
  for(const e of ordered) latest.set(e.stage,e)
  const model = ordered.filter(e=>e.stage==="model" && e.status==="started").length
  const email = ordered.filter(e=>e.stage==="email" && e.status==="started").length
  const usage = ordered.filter(e=>e.stage==="model" && e.metrics.inputTokens!==undefined && e.metrics.outputTokens!==undefined)
  const completeCost = model>0 && usage.length===model && usage.every(e=>e.metrics.estimatedUsd!==undefined)
  return {latest,modelAttempts:model,emailAttempts:email,inputTokens:usage.length?usage.reduce((n,e)=>n+(e.metrics.inputTokens??0),0):null,
    outputTokens:usage.length?usage.reduce((n,e)=>n+(e.metrics.outputTokens??0),0):null,
    estimatedUsd:completeCost?usage.reduce((n,e)=>n+(e.metrics.estimatedUsd??0),0):null}
}
