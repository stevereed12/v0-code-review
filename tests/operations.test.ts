import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { randomUUID } from "node:crypto"
import { eventSchema, ingestOps, isOpsAdmin, summarizeOps, type OpsEvent } from "../lib/operations"
const secret="x".repeat(32)
const event:OpsEvent={eventId:randomUUID(),runId:randomUUID(),sessionDate:"2026-11-27",mode:"shadow",stage:"model",status:"ok",occurredAt:"2026-11-27T13:00:00.000Z",metrics:{model:"test-model",inputTokens:100,outputTokens:50,estimatedUsd:0.001}}
test("administrator access fails closed",()=>{const id=randomUUID();assert.equal(isOpsAdmin(id,id),true);assert.equal(isOpsAdmin(id,undefined),false);assert.equal(isOpsAdmin(randomUUID(),id),false)})
test("ingest rejects unauthorized and arbitrary sensitive fields",async()=>{
  let inserts=0
  const deps={secret,now:()=>new Date(event.occurredAt),insert:async()=>{inserts++}}
  const req=(key:string,body:unknown)=>new Request("https://example.com/api/internal/operations",{method:"POST",headers:{authorization:"Bearer "+key,"content-type":"application/json"},body:JSON.stringify(body)})
  assert.equal((await ingestOps(req("bad",event),deps)).status,401)
  assert.equal((await ingestOps(req(secret,{...event,metrics:{...event.metrics,email:"person@example.com"}}),deps)).status,422)
  assert.equal((await ingestOps(req(secret,event),deps)).status,200)
  assert.equal(inserts,1)
})
test("usage and estimates do not pretend missing attempts are free",()=>{
  const start:OpsEvent={...event,eventId:randomUUID(),status:"started",metrics:{},occurredAt:"2026-11-27T12:59:00.000Z"}
  assert.equal(summarizeOps([start,event]).estimatedUsd,0.001)
  assert.equal(summarizeOps([start,event,{...start,eventId:randomUUID()}]).estimatedUsd,null)
  assert.equal(eventSchema.safeParse({...event,metrics:{recipients:5,accepted:2,failed:1}}).success,false)
})
test("a market pricing hold is a valid operations event",()=>{
  const held:OpsEvent={...event,eventId:randomUUID(),stage:"publish",status:"failed",metrics:{reason:"quality_failed",missingSections:["market_pricing"]}}
  assert.equal(eventSchema.safeParse(held).success,true)
  assert.equal(eventSchema.safeParse({...held,metrics:{reason:"quality_failed",missingSections:["inbox"]}}).success,false)
})

test("unified member landing bypasses legacy API-key onboarding and retains checkout verification",()=>{
  const dashboard=readFileSync("app/dashboard/page.tsx","utf8")
  assert.ok(dashboard.indexOf('WHITE80_UNIFIED_MEMBER_HOME === "1"')<dashboard.indexOf("const supabase ="))
  const onboarding=readFileSync("app/onboarding/page.tsx","utf8")
  assert.ok(onboarding.includes("await verifyCheckoutSession(session_id)"))
  assert.ok(onboarding.includes('redirect("/dashboard/morning-edition")'))
  assert.ok(onboarding.includes("<LegacyOnboarding />"))
})
