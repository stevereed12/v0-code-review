import { GridSection } from "./grid"
import {DATA_UNAVAILABLE,emptySignalsNote,isDataUnavailable,isPricingUnavailable,marketSessionLabel,targetProviderLabel,type ResearchEdition,type TickerResearch} from "@/lib/research-edition"
import {formatPercentMove,moveInkVar,readMove,verdictBorderVar,type MoveDirection} from "@/lib/move-readout"
import Link from "next/link"
import type {CSSProperties} from "react"
import ScenarioCalculator from "@/components/asymmetry/scenario-calculator"
type Mode="daily"|"rocket"|"asymmetry"
type Brief=NonNullable<ResearchEdition["research"]["brief"]>
const fullDateTime=new Intl.DateTimeFormat("en-US",{
  timeZone:"America/New_York",year:"numeric",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short",
})
const observationDate=(asOf:string)=>asOf.includes("T")?fullDateTime.format(new Date(asOf)):asOf
const usd=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:4})
const multiples=new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:4})
function futuresRowStyle(direction:MoveDirection):CSSProperties{
  return {"--row-move":moveInkVar(direction)} as CSSProperties
}
const quoteKind={trade:"Premarket trade",observation:"Published premarket snapshot",report:"Published premarket report","last-verified":"Last verified, not current"} as const
function hygieneNotes(hygiene:NonNullable<Brief["hygiene"]>|undefined):string[]{
  if(!hygiene)return []
  if(typeof hygiene==="string")return [hygiene]
  if(Array.isArray(hygiene))return [...hygiene]
  return hygiene.notes??[]
}
const metricLabels={target:"Consensus target",rating:"Consensus rating",analysts:"Analyst count",trailingPE:"Trailing P/E",forwardPE:"Forward P/E",eps:"Consensus EPS estimate"} as const

function TickerFields({symbol,row}:{symbol:string;row?:TickerResearch}){
  const byMetric=new Map(row?.metrics.map(m=>[m.metric,m]))
  const quote=row?.quote,target=byMetric.get("target")
  const upside=quote&&quote.kind!=="last-verified"&&target?.metric==="target"?(target.value/quote.value-1)*100:NaN
  const metrics=Object.entries(metricLabels).map(([key,label])=>{
    const metric=byMetric.get(key as keyof typeof metricLabels)
    if(!metric)return {label}
    switch(metric.metric){
      case "target": return {label:targetProviderLabel(metric.source,label),value:usd.format(metric.value),evidence:metric}
      case "eps": return {label,value:usd.format(metric.value),evidence:metric,
        note:metric.periodEnd?<>Period ending <time dateTime={metric.periodEnd}>{metric.periodEnd}</time></>:"Period end not verified"}
      case "trailingPE": case "forwardPE": return {label,value:multiples.format(metric.value)+"×",evidence:metric}
      default: return {label,value:String(metric.value),evidence:metric}
    }
  })
  const fields=[
    {label:"Share price",value:quote&&usd.format(quote.value),evidence:quote,note:quote&&[quoteKind[quote.kind],quote.session&&marketSessionLabel[quote.session]].filter(Boolean).join(" · ")},
    metrics[0],
    {label:"Implied upside/downside",value:Number.isFinite(upside)?formatPercentMove(upside):undefined,
      note:Number.isFinite(upside)?"Consensus target versus displayed share price":undefined},
    ...metrics.slice(1),
  ]
  return <dl aria-label={`${symbol} ticker research`} className="edition-quote-grid grid overflow-hidden rounded-lg border border-border text-sm sm:grid-cols-2">
    {fields.map(({label,value,evidence,note})=>{
      const move=label==="Implied upside/downside"?readMove(Number.isFinite(upside)?upside:null):null
      return <div key={label} className="px-3 py-2">
      <dt className="text-xs text-foreground/70">{label}</dt>
      <dd className="font-semibold" style={move?{color:moveInkVar(move.direction)}:undefined}>{value??DATA_UNAVAILABLE}</dd>
      {isDataUnavailable(value)&&<dd className="text-xs font-semibold uppercase">data unavailable</dd>}
      {evidence&&"stale" in evidence&&evidence.stale&&<dd className="text-xs font-semibold uppercase">Stale</dd>}
      {note&&<dd className="text-xs text-foreground/70">{note}</dd>}
      {evidence&&<dd className="text-xs text-foreground/70">
        <a className="underline" href={evidence.sourceUrl} target="_blank" rel="noopener noreferrer">{evidence.source}</a>
        {" · "}<time dateTime={evidence.asOf}>{observationDate(evidence.asOf)}</time>
        {evidence.session&&<> · {marketSessionLabel[evidence.session]}</>}
      </dd>}
    </div>})}
  </dl>
}

const screenedPlay=/^(Highest conviction|Hidden gem|Value play|Catalyst play|Contrarian|Second-order play|Research focus) · (Screen \d{1,3}\/100 · Coverage \d{1,3}\/100|Limited data) · (What changed · )?([\s\S]+)$/
function PlayLead({text}:{text:string}){
 const match=screenedPlay.exec(text)
 if(!match)return <p>{text}</p>
 return <div className="space-y-3">
   <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
     <span className="font-semibold text-primary">{match[1]}</span>
     <span className="font-mono text-xs text-foreground/85">{match[2]}</span>
   </div>
   <p><strong>{match[3]?"What changed":"Catalyst"}</strong> · {match[4]}</p>
 </div>
}
function ScreenGuide(){
 return <details className="rounded-xl border border-border bg-card px-5 py-4 text-sm text-foreground">
   <summary className="cursor-pointer font-semibold">How White 80 selects Top Plays</summary>
   <div className="mt-3 space-y-3 leading-relaxed">
     <p>The screen uses information available before the morning draft. We review filings, look for different business drivers and require new evidence for returning companies. Quotes on this page may be newer than the screen.</p>
     <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
       {([["Revenue and earnings acceleration",20],["Valuation versus growth",15],["Estimate revisions",15],["Upcoming events and recent filings",15],["Potential upside versus downside",15],["Relative strength and volume",10],["Balance sheet and cash flow",10]] as const).map(([factor,weight])=>
         <div className="flex justify-between gap-3 border-b border-border py-1.5" key={factor}><dt>{factor}</dt><dd className="font-mono tabular-nums">{weight}</dd></div>)}
     </dl>
     <p><strong>Screen</strong> shows points earned out of 100. <strong>Coverage</strong> shows how many points had data available. Missing inputs earn zero. Below 65 points of coverage, we show “Limited data.” The score is experimental and has no established predictive record.</p>
   </div>
 </details>
}
export function ResearchView({edition,mode,bookmark}:{edition:ResearchEdition|null;mode:Mode;bookmark?:React.ReactNode}){
 const data=edition?.research;const date=edition?.sessionDate
 const hasScreen=data?.cards.some(c=>screenedPlay.test(c.why))
 const captured=edition?new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date(edition.capturedAt)):null
 const brief=data?.brief
 const flagship=brief?.flagship
 const pastMarket=brief?.lastVerifiedMarket
 const quant=brief?.quant!==undefined||pastMarket?new Map(brief?.quant?.map(r=>[r.symbol,r])):null
 const tickerFields=(symbol:string)=>quant&&<TickerFields symbol={symbol} row={quant.get(symbol)}/>
 const sources=(ss:{url:string;title:string;source:string}[])=> <div className="mt-2 flex flex-wrap gap-3 text-xs">{ss.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{s.title} · {s.source}</a>)}</div>
 const stories=(title:string,items:NonNullable<NonNullable<ResearchEdition["research"]["brief"]>["market"]>)=><section className="space-y-3"><h2 className="text-2xl font-semibold">{title}</h2>{items.map((s,i)=><article key={i} className="rounded-xl border border-border bg-card p-5"><h3 className="font-semibold">{s.title}</h3><p className="mt-2">{s.summary}</p>{sources(s.sources)}</article>)}</section>
 const prices=brief?.pricing
 const priceVal=(x:NonNullable<typeof prices>[number])=>x.unit==="percent"?x.value.toFixed(2)+"%":x.unit==="usd-gallon"?"$"+x.value.toFixed(3)+"/gal":(x.unit==="usd"?"$":"")+x.value.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:4})
 const priceTime=(asOf:string)=>asOf.includes("T")?new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",dateStyle:"medium",timeStyle:"short"}).format(new Date(asOf))+" ET":asOf
 const tape=brief?.reportedTape
 const tapeVal=(r:NonNullable<typeof tape>[number])=>(r.approximate?"About ":"")+(r.unit==="usd"?"$":"")+
   new Intl.NumberFormat("en-US",{maximumFractionDigits:4,signDisplay:r.unit==="pct-move"?"exceptZero":"auto"}).format(r.value)+
   (r.unit.startsWith("pct-")?"%":r.unit==="points"?" pts":"")
 const priceRows=(rows:NonNullable<Brief["pricing"]>,historical=false)=><div className="overflow-hidden rounded-xl border border-border"><table className="edition-pricing w-full border-collapse text-sm"><caption className="sr-only">Quote and pricing observations</caption><thead><tr className="text-left text-xs text-foreground/70"><th scope="col" className="px-3 py-2 font-medium">Instrument</th><th scope="col" className="px-3 py-2 font-medium">Price</th><th scope="col" className="px-3 py-2 font-medium">% change</th></tr></thead><tbody>{rows.map(r=>{
   const change=r.reference?(r.value/r.reference.value-1)*100:null
   const move=readMove(change)
   const futures=r.kind==="futures-trade"
   return <tr key={r.kind+"/"+r.symbol} data-futures={futures?"true":undefined} style={futures?futuresRowStyle(move.direction):undefined}>
     <td className="px-3 py-2 align-top">{r.label}<br/><span className="text-xs text-foreground/70">{historical?<time dateTime={r.asOf}>{observationDate(r.asOf)}</time>:priceTime(r.asOf)}{r.session&&<> · {marketSessionLabel[r.session]}</>} · <a className="underline" href={r.sourceUrl}>{r.source}</a>{r.lateCaptureAt&&<> · Late capture <time dateTime={r.lateCaptureAt}>{observationDate(r.lateCaptureAt)}</time></>}{typeof r.hygiene==="string"&&isDataUnavailable(r.hygiene)&&<> · {DATA_UNAVAILABLE}</>}</span></td>
     <td className="whitespace-nowrap px-3 py-2 align-top font-semibold">{priceVal(r)}{r.stale&&<span className="ml-2 inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">Stale</span>}</td>
     <td className="px-3 py-2 align-top" style={{color:moveInkVar(move.direction)}}><span className="whitespace-nowrap font-semibold">{formatPercentMove(change)}</span>{r.reference&&<span className="mt-1 block text-xs font-normal">vs {r.reference.kind==="prior-close"?"prior close":"prior settlement"}{historical&&<> (<time dateTime={r.reference.date}>{r.reference.date}</time>)</>}</span>}</td>
   </tr>})}</tbody></table></div>
 const reportedRows=(rows:NonNullable<Brief["reportedTape"]>,historical=false)=><ul className="divide-y rounded-xl border p-4">{rows.map(r=><li key={r.symbol+"/"+r.unit} className="py-2">
   <strong>{r.label} · {r.unit==="pct-move"?<span style={{color:moveInkVar(readMove(r.value).direction)}}>{r.approximate?"About ":""}{formatPercentMove(r.value)}</span>:tapeVal(r)}</strong><div className="flex flex-wrap gap-3 text-xs">{r.evidence.map(e=><a key={e.url} href={e.url} target="_blank" rel="noopener noreferrer" className="underline">{e.publisher} · {e.timeKind==="observation"?"as of":"reported"} {historical?<time dateTime={e.reportedAt}>{observationDate(e.reportedAt)}</time>:priceTime(e.reportedAt)}</a>)}</div>
 </li>)}</ul>
 return <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-8">
 <header className="border-b border-border pb-5">
 <div className="flex flex-wrap items-center justify-between gap-3">
   <p className="font-mono text-xs tracking-wider text-primary">WHITE 80 PRO</p>
   {bookmark}
 </div>
 <h1 className="mt-3 font-display text-5xl sm:text-6xl">{mode==="daily"?"The Daily":mode==="rocket"?"Rocket Board":"Asymmetry Index"}</h1><p className="mt-2 text-sm text-foreground/70">{date?"Market session · "+date+" · Research captured "+captured:"No public-source edition available."}</p></header>
 <nav aria-label="Research for this session" className="flex flex-wrap gap-4 text-sm">{[["morning-edition","The Daily"],["rocket-board","Rocket Board"],["asymmetry","Asymmetry Index"]].map(([path,label])=><Link key={path} className="text-primary underline" href={`/dashboard/${path}${date?"?date="+date:""}`}>{label}</Link>)}</nav>
 {mode==="daily"&&!!tape?.length&&<section className="space-y-3">
   <h2 className="text-2xl font-semibold">Premarket Pricing · Reported</h2>
   <p className="text-sm text-foreground/70">Figures cited in time-stamped coverage. These are reported snapshots, not direct exchange quotes.</p>
   {reportedRows(tape)}
 </section>}
 {mode==="asymmetry"&&<><details open className="rounded-xl border border-border p-5"><summary className="font-semibold cursor-pointer">Understanding asymmetry · Quick guide</summary><p className="mt-3">A potential gain compared with a potential loss. An upside of 40% against downside of 10% is 4:1 reward-to-risk. Consider probabilities, horizon, and thesis invalidation. A scenario is not a maximum loss or forecast.</p></details><p className="rounded border border-border p-4 text-foreground/75">{quant?"Market index and equity scenarios are not scored. A consensus target comparison is not a scenario or forecast.":"Market index and numerical equity scenarios are not scored: no licensed reference prices or calibrated inputs."}</p></>}
 {mode==="rocket"&&!hasScreen&&<p className="rounded border border-border p-4 text-foreground/75">This edition uses a qualitative catalyst watchlist. {quant?"Each quote includes its source and observation time.":"Price and volume data are unavailable."}</p>}
 {mode==="daily"&&brief&&<>
   {stories("Executive Brief",[brief.executive])}
   {data.limitations.filter(isPricingUnavailable).map(s=><p key={s} className="rounded-lg border border-border bg-card px-4 py-3 text-sm font-semibold">{s}</p>)}
   {prices&&<section id="edition-pricing" className="space-y-3"><h2 className="text-2xl font-semibold">Market Pricing</h2>{brief.lateCaptureAt&&<p className="text-sm font-semibold">Late capture <time dateTime={brief.lateCaptureAt}>{observationDate(brief.lateCaptureAt)}</time></p>}{hygieneNotes(brief.hygiene).map(note=><p key={note} className="text-sm font-semibold">{isDataUnavailable(note)?DATA_UNAVAILABLE:note}</p>)}{brief.hygiene&&typeof brief.hygiene==="object"&&!Array.isArray(brief.hygiene)&&brief.hygiene.stale&&<p className="text-sm font-semibold uppercase">Stale</p>}{prices.length?priceRows(prices):<p className="font-semibold">{DATA_UNAVAILABLE}. No verified pricing observations were available.</p>}{(!prices.some(r=>r.kind==="premarket-trade")||!prices.some(r=>r.kind==="futures-trade"))&&<p className="text-sm font-semibold">{DATA_UNAVAILABLE} · Missing from this edition · {["premarket-trade","futures-trade"].filter(k=>!prices.some(r=>r.kind===k)).map(k=>k==="premarket-trade"?"premarket stock prices":"futures prices").join(" and ")}.</p>}</section>}
   {pastMarket&&<section className="space-y-3 rounded-xl border border-border bg-card p-5">
     <h2 className="text-2xl font-semibold">Last Verified Market Snapshot</h2>
     <p className="text-sm text-foreground/75">Historical observations, not current prices. Snapshot captured <time dateTime={pastMarket.capturedAt}>{observationDate(pastMarket.capturedAt)}</time>.</p>
     {!!pastMarket.pricing.length&&<><h3 className="font-semibold">Historical pricing</h3>{priceRows(pastMarket.pricing,true)}</>}
     {!!pastMarket.reportedTape.length&&<><h3 className="font-semibold">Historical reported premarket snapshots</h3>{reportedRows(pastMarket.reportedTape,true)}</>}
     {!pastMarket.pricing.length&&!pastMarket.reportedTape.length&&<p>No verified market observations in this snapshot.</p>}
   </section>}
   {stories(flagship?"Macro Pulse":"Market Intelligence",brief.market)}
   {flagship&&<>{stories("Top Catalysts",flagship.catalysts)}{stories("Sector Rotation",flagship.rotation)}</>}
   {brief.grid&&<GridSection grid={brief.grid}/>}
 </>}
 {mode==="daily"&&flagship&&<section id="edition-verdict" className="border-l-4 pl-4" style={{borderLeftColor:verdictBorderVar(flagship.verdict.stance)}}><h2 className="text-2xl font-semibold">Verdict</h2><p className="mt-2 font-semibold">{flagship.verdict.stance}</p><p className="mt-2">{flagship.verdict.call.summary}</p><p className="mt-2"><strong>What flips the call</strong> {flagship.verdict.flip}</p>{sources(flagship.verdict.call.sources)}</section>}
 {mode==="daily"&&data&&data.cards.length>0&&<h2 className="text-2xl font-semibold">{flagship?"White80 Top Plays · Rocket Watchlist":"Rocket Watchlist"}</h2>}
 {hasScreen&&<ScreenGuide/>}
 {data?.cards.map(c=><article key={c.ticker} className="rounded-xl border border-border bg-card p-5 space-y-3"><h2 className="font-mono text-2xl">{c.ticker}</h2><PlayLead text={c.why}/>{tickerFields(c.ticker)}<div className="grid gap-3 sm:grid-cols-2"><p><strong>Bull case:</strong> {c.bullCase}</p><p><strong>Bear case:</strong> {c.bearCase}</p></div><p><strong>Invalidation:</strong> {c.invalidation}</p>{sources(c.sources)}</article>)}
 {mode==="daily"&&flagship&&<><section className="space-y-2"><h2 className="text-2xl font-semibold">Vibe Check</h2><h3 className="font-semibold">{flagship.vibe.headline.title}</h3><p>{flagship.vibe.headline.summary}</p><p><strong>Contrarian read</strong> {flagship.vibe.contrarian}</p>{sources(flagship.vibe.headline.sources)}</section><section className="space-y-3"><h2 className="text-2xl font-semibold">Watchlist Signals</h2>{flagship.signals.length?flagship.signals.map(s=><article key={s.ticker} className="rounded-xl border border-border bg-card p-5 space-y-2"><h3 className="font-mono text-xl">{s.ticker}</h3>{tickerFields(s.ticker)}<p><strong>Setup</strong> {s.setup}</p><p><strong>Trigger</strong> {s.trigger}</p><p><strong>Risk</strong> {s.risk}</p>{sources(s.sources)}</article>):<p>{emptySignalsNote(data?.limitations??[])}</p>}</section></>}
 {mode==="daily"&&data&&data.stories.length>0&&stories("AI & Technology Research",data.stories)}
 {mode==="daily"&&data&&(brief?(brief.secAnalysis.length>0&&<section className="space-y-3"><h2 className="text-2xl font-semibold">SEC Analysis</h2>{brief.secAnalysis.map(a=>{const filing=data.filings.find(f=>f.url===a.url)!;return <article key={a.url} className="rounded-xl border border-border bg-card p-5"><h3 className="font-semibold">{filing.ticker} · filed {filing.date}</h3><p className="mt-2"><strong>What changed</strong> {a.whatChanged}</p><p className="mt-2"><strong>Why it matters</strong> {a.whyItMatters}</p>{a.whatToWatch&&<p className="mt-2"><strong>What to watch next</strong> {a.whatToWatch}</p>}{sources([filing])}</article>})}</section>):<section><h2 className="text-xl font-semibold">Recent SEC filings</h2>{sources(data.filings)}</section>)}
 {mode==="daily"&&brief&&<>{stories("Forward Outlook",brief.outlook)}<section><h2 className="text-2xl font-semibold">The Tape &amp; The Thesis</h2><a href={brief.podcast.url} className="text-primary underline" rel="noopener noreferrer" target="_blank">{brief.podcast.kind==="episode"?"Listen to today’s episode":brief.podcast.kind==="show"?"Listen on Spotify":"Find the show on Spotify"}</a></section></>}
 {mode==="daily"&&data&&!brief&&data.stories.length===0&&<p className="rounded border border-border p-4">This archived edition contains filing metadata only. A complete research brief was not available.</p>}
 {data&&<section className="space-y-1 text-xs text-foreground/65">{data.limitations.map(s=><p key={s}>{prices&&s==="Public-source research. No live quotes or numerical rankings."?"Market observations are timestamped or dated. No numerical rankings.":s}</p>)}</section>}
 {mode==="asymmetry"&&<ScenarioCalculator/>}
 </main>
}
