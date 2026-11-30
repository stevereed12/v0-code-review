import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { eventSchema, isOpsAdmin, summarizeOps, stages, type OpsEvent } from "@/lib/operations"
import { parseSession } from "@/lib/rocket-board"

export const dynamic="force-dynamic"
export const metadata: Metadata={title:"Operations Center | White80",robots:{index:false,follow:false}}
const names: Record<OpsEvent["stage"],string>={prepare:"Preparation",massive_snapshot:"Massive quotes",massive_news:"Massive news",nasdaq_calendar:"Nasdaq earnings",economic_calendar:"Economic calendar",collect:"Data collection",fmp_extended:"FMP extended trades",fmp_regular:"FMP prior close",verify:"Independent verification",model:"OpenAI analysis",save:"Immutable edition",publish:"Website upload",readback:"Website readback",email:"Email submission"}
const time=new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles",hour:"numeric",minute:"2-digit",second:"2-digit"})
const tone=(s?:string)=>s==="ok"?"text-primary":s==="failed"?"text-destructive":s==="degraded"?"text-amber-500":"text-foreground/65"
const fmt=(n:number|null|undefined)=>n==null?"—":n.toLocaleString("en-US")
export default async function OperationsPage({searchParams}:{searchParams:Promise<{date?:string|string[];mode?:string|string[]}>}){
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  if(error||!user)redirect("/auth/login?next=%2Fdashboard%2Foperations")
  if(!isOpsAdmin(user.id,process.env.WHITE80_OPS_ADMIN_IDS))notFound()
  const params=await searchParams
  const mode=params.mode==="shadow"?"shadow":"unified"
  const requested=parseSession(params.date)
  if(params.date!==undefined&&!requested)notFound()
  let events:OpsEvent[]=[];let dates:string[]=[];let lastSuccess:string|null=null;let unavailable=false;let truncated=false
  try{
    const admin=createAdminClient()
    const sessions=await admin.from("white80_ops_events").select("session_date").eq("mode",mode).order("session_date",{ascending:false}).limit(1000)
    if(sessions.error)throw sessions.error
    dates=[...new Set((sessions.data??[]).map(r=>String(r.session_date)))].slice(0,20)
    const date=requested??dates[0]
    const success=await admin.from("white80_ops_events").select("session_date").eq("mode",mode).eq("stage",mode==="shadow"?"prepare":"email").eq("status","ok").order("session_date",{ascending:false}).limit(1).maybeSingle()
    if(success.error)throw success.error
    lastSuccess=success.data?.session_date??null
    if(date){
      const result=await admin.from("white80_ops_events").select("event").eq("mode",mode).eq("session_date",date).order("occurred_at",{ascending:false}).limit(1000)
      if(result.error)throw result.error
      truncated=(result.data?.length??0)>=1000
      events=(result.data??[]).flatMap(row=>{const p=eventSchema.safeParse(row.event);return p.success?[p.data]:[]})
    }
  }catch{unavailable=true}
  const s=summarizeOps(events)
  const verification=s.latest.get("verify")?.metrics
  const email=s.latest.get("email")?.metrics
  const save=s.latest.get("save")
  const status=s.latest.get(mode==="shadow"?"prepare":"email")
  const date=requested??dates[0]
  return <main className="mx-auto max-w-6xl space-y-6 px-4 py-9 sm:px-8">
    <header className="border-b border-border pb-5">
      <Link href="/dashboard/morning-edition" className="text-sm text-foreground/70">← Intelligence desk</Link>
      <Link href="/dashboard/growth" className="ml-4 text-sm text-primary underline">Growth Command Center →</Link>
      <p className="mt-5 font-mono text-xs tracking-widest text-primary">WHITE80 / ADMIN ONLY</p>
      <h1 className="mt-2 text-4xl font-semibold sm:text-6xl">Operations Center<span className="text-primary">.</span></h1>
      <p className="mt-2 text-sm text-foreground/75">Morning pipeline health, cost and distribution. Times shown in Pacific.</p>
    </header>
    <nav className="flex flex-wrap gap-2" aria-label="Run environment">{(["unified","shadow"] as const).map(m=><Link key={m} href={`?mode=${m}`} aria-current={mode===m?"page":undefined} className={`rounded border px-4 py-2 text-sm ${mode===m?"border-primary text-primary":"border-border"}`}>{m==="unified"?"Live pipeline":"Shadow / no email"}</Link>)}</nav>
    {unavailable?<p role="alert" className="rounded border border-destructive/40 p-4">Telemetry storage is unavailable. No success is assumed.</p>:<>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span>Session: {date??"No recorded session"}</span><Link href={`?mode=${mode}${date?"&date="+date:""}`} className="underline text-primary">Reload</Link>
        <span className="text-foreground/65">Last successful {mode==="shadow"?"preparation":"email submission"}: {lastSuccess??"None recorded"}</span>
      </div>
      <nav aria-label="Recent sessions" className="flex flex-wrap gap-2">{dates.map(d=><Link key={d} href={`?mode=${mode}&date=${d}`} className={`rounded border px-2 py-1 text-xs ${d===date?"border-primary text-primary":"border-border"}`}>{d}</Link>)}</nav>
      {!events.length&&<p className="rounded-xl border border-border p-5 text-foreground/75">No telemetry recorded for this session. This is not evidence that a run succeeded or failed.</p>}
      {truncated&&<p className="text-sm text-amber-500">Showing newest 1,000 events; totals may be incomplete.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Pipeline",status?.status??"Not recorded",save?.metrics.analysis??"No saved edition"],
          ["Quote verification",verification?.checked===undefined?"—":`${verification.passed}/${verification.checked}`,`${fmt(verification?.omitted)} omitted`],
          ["OpenAI cost",s.estimatedUsd===null?"—":`$${s.estimatedUsd.toFixed(4)}`,`${s.modelAttempts} attempts · ${fmt(s.inputTokens)} in / ${fmt(s.outputTokens)} out`],
          ["Email submission",email?.recipients===undefined?"—":`${email.accepted}/${email.recipients}`,`${s.emailAttempts} attempts · ${fmt(email?.failed)} failed (latest)`]
        ].map(([label,value,detail])=><div key={label} className="rounded-xl border border-border bg-card p-4"><p className="text-xs uppercase tracking-wide text-foreground/65">{label}</p><p className="mt-2 break-words font-mono text-2xl text-primary">{value}</p><p className="mt-2 text-xs text-foreground/65">{detail}</p></div>)}
      </div>
      <p className="text-xs text-foreground/65">Model cost is an estimate only when configured rates and complete usage are available; other provider fees are not measured. Email acceptance is not inbox delivery; counts are per attempt, not unique recipients across retries.</p>
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-xl font-semibold">Stage health</h2>
        <div className="mt-3 divide-y divide-border">{stages.map(stage=>{const e=s.latest.get(stage);return <div key={stage} className="grid grid-cols-[1fr_auto] gap-2 py-3 sm:grid-cols-[1fr_7rem_9rem]"><span>{names[stage]}</span><span className={tone(e?.status)}>{e?.status??(mode==="shadow"&&["publish","readback","email"].includes(stage)?"Not scheduled":"Not recorded")}</span><span className="text-xs text-foreground/65">{e?time.format(new Date(e.occurredAt))+" · "+(e.metrics.durationMs===undefined?"—":(e.metrics.durationMs/1000).toFixed(1)+"s"):"—"}</span></div>})}</div>
      </section>
      {!!verification?.omittedTickers?.length&&<section className="rounded-xl border border-border p-5"><h2 className="font-semibold">Excluded quotes</h2><p className="mt-2 break-words font-mono text-sm">{verification.omittedTickers.join(", ")}</p><p className="mt-2 text-xs text-foreground/65">Independent quote check failed or data was unavailable. Volume and calendar/news verification remain separate gaps.</p></section>}
      <section className="rounded-xl border border-border p-5"><h2 className="text-xl font-semibold">Event log / retries</h2><div className="mt-3 divide-y divide-border">{[...events].sort((a,b)=>b.occurredAt.localeCompare(a.occurredAt)).map(e=><div key={e.eventId} className="grid gap-1 py-2 text-sm sm:grid-cols-[8rem_1fr_6rem_1fr]"><span className="font-mono text-xs">{time.format(new Date(e.occurredAt))}</span><span>{names[e.stage]}</span><span className={tone(e.status)}>{e.status}</span><span className="text-xs text-foreground/65">{e.metrics.reason?.replaceAll("_"," ")??(e.metrics.model??"")}</span></div>)}</div></section>
    </>}
  </main>
}
