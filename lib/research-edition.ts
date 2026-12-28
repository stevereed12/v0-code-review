import {gridSchema} from "./grid"
import {z} from "zod"
import {morningEditionSchema} from "./morning-edition"
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+"T12:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s})
const marketSession=z.enum(["premarket","regular","after-hours","prior-close","close","overnight"])
const hygiene=z.union([
  z.string().min(1).max(240),
  z.array(z.string().min(1).max(240)).max(8),
  z.object({stale:z.boolean().optional(),notes:z.array(z.string().min(1).max(240)).max(8).optional()}).strict(),
])
const freeDataHost=(host:string)=>["query1.finance.yahoo.com","query2.finance.yahoo.com","finance.yahoo.com","api.nasdaq.com","www.nasdaq.com"].includes(host)
const provenance={
  retrievedAt:z.string().datetime().optional(),
  session:marketSession.optional(),
  stale:z.boolean().optional(),
  hygiene:hygiene.optional(),
  lateCaptureAt:z.string().datetime().optional(),
}
const ticker=z.string().regex(/^[A-Z][A-Z0-9.-]{0,9}$/)
const url=z.string().url().max(2048).refine(s=>{try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&["sec.gov","bls.gov","bea.gov","federalreserve.gov","treasury.gov","census.gov","eia.gov","ismworld.org","cmegroup.com","cboe.com","nyse.com","nist.gov","energy.gov","nvidia.com","amd.com","intel.com","tsmc.com","asml.com","microsoft.com","blog.google","deepmind.google","openai.com","anthropic.com","arxiv.org","nasdaq.com","bis.gov","commerce.gov","fda.gov","investors.micron.com","investor.marvell.com","investors.broadcom.com","investor.seagate.com","investor.lumentum.com","investor.fb.com","abc.xyz","reuters.com","finance.yahoo.com","cnbc.com","investing.com","wsj.com","bloomberg.com","morningstar.com","investopedia.com","wiseview.ai","barrons.com","apnews.com","thecompanychronicle.com"].some(d=>u.hostname===d||u.hostname.endsWith("."+d))}catch{return false}})
const source=z.object({url,title:z.string().min(1).max(300),source:z.string().min(1).max(150)})
const filing=source.extend({ticker,date,form:z.enum(["8-K","10-Q","10-K","6-K","20-F"])})
const sizingToken=/\b[A-Z][A-Z0-9.-]{0,9}\s+[+\-\u2212]\d+\.\d%/g
const prose=(max:number)=>z.string().min(1).max(max).refine(s=>{const t=s.replace(sizingToken," ");return !/[<>$%]/.test(t)&&!/https?:|\b\d+(?:[.,]\d+)*\s+(?:percent|basis points?|bps|dollars?|million|billion|trillion)\b/i.test(t)})
const story=z.object({title:prose(160),summary:prose(700),sources:z.array(source).min(1).max(5)})
const card=z.object({ticker,why:prose(400),bullCase:prose(400),bearCase:prose(400),invalidation:prose(400),sources:z.array(source).min(1).max(5)})
const fullStory=story.extend({summary:prose(700).refine(s=>s.trim().length>=35)})
const podcast=z.object({kind:z.enum(["episode","show","search"]),url:z.string()}).strict().refine(p=>p.kind==="search"?p.url==="https://open.spotify.com/search/"+encodeURIComponent("The Tape & The Thesis"):new RegExp("^https://open[.]spotify[.]com/"+p.kind+"/[A-Za-z0-9]{22}$").test(p.url))
const flagship=z.object({
  catalysts:z.array(fullStory).min(3).max(6),
  rotation:z.array(fullStory).min(3).max(6),
  verdict:z.object({stance:z.enum(["Risk-on","Risk-off","Mixed"]),call:fullStory,flip:prose(850).refine(s=>s.trim().length>=70)}).strict(),
  vibe:z.object({headline:fullStory,contrarian:prose(950).refine(s=>s.trim().length>=85)}).strict(),
  signals:z.array(z.object({ticker,setup:prose(650).refine(s=>s.trim().length>=70),trigger:prose(440).refine(s=>s.trim().length>=45),risk:prose(440).refine(s=>s.trim().length>=45),sources:z.array(source).min(1).max(5)}).strict()).min(0).max(6),
}).strict()
const pricingRow=z.object({
  symbol:z.string().regex(/^[A-Z0-9][A-Z0-9.:-]{0,15}$/),label:z.string().min(1).max(80).regex(/^[^<>\r\n]+$/),
  value:z.number().finite().min(-5).max(10_000_000),unit:z.enum(["percent","usd-gallon","usd","points"]),
  kind:z.enum(["treasury","retail-fuel","premarket-trade","futures-trade"]),asOf:z.union([date,z.string().datetime()]),
  reference:z.object({value:z.number().finite().positive().max(10_000_000),date,kind:z.enum(["prior-close","prior-settlement"])}).strict().optional(),
  source:z.string().min(1).max(100).regex(/^[^<>\r\n]+$/),
  sourceUrl:z.string().url().max(1024).refine(s=>{try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&!u.hash}catch{return false}}),
  expectedAsOf:date.optional(),
  ...provenance,
}).strict().refine(row=>{
  let link:URL;try{link=new URL(row.sourceUrl)}catch{return false}
  if(row.reference&&(row.kind==="premarket-trade"?row.reference.kind!=="prior-close":row.kind==="futures-trade"?row.reference.kind!=="prior-settlement":true))return false
  if(row.kind==="treasury")return row.unit==="percent"&&date.safeParse(row.asOf).success&&row.value<=35&&link.hostname==="home.treasury.gov"
  if(row.kind==="retail-fuel")return row.unit==="usd-gallon"&&date.safeParse(row.asOf).success&&row.value>0&&row.value<25&&link.hostname==="www.eia.gov"
  return row.value>0&&row.asOf.includes("T")&&(row.unit==="usd"||row.kind==="futures-trade"&&row.unit==="points")&&(!link.search||freeDataHost(link.hostname))
})
const reportedEvidence=z.object({url,publisher:z.enum(["Reuters","Yahoo Finance","CNBC","WSJ","Bloomberg","Morningstar","Investopedia","WiseView","Barron's","Associated Press","The Company Chronicle"]),reportedAt:z.string().datetime(),timeKind:z.enum(["observation","report"]).optional()}).strict()
const reportedMove=z.object({symbol:ticker,label:z.string().min(1).max(64).regex(/^[^<>\r\n]+$/),
  value:z.number().finite().min(-100).max(10_000_000),unit:z.enum(["usd","points","pct-move","pct-level"]),approximate:z.boolean(),
  evidence:z.array(reportedEvidence).min(1).max(2)}).strict().refine(r=>
  (r.evidence.length===1||r.evidence[0].publisher!==r.evidence[1].publisher&&r.evidence[0].url!==r.evidence[1].url)&&
  (r.unit==="pct-move"?Math.abs(r.value)<=100:r.value>=0)&&
  (r.evidence.length===1||Math.abs(Date.parse(r.evidence[0].reportedAt)-Date.parse(r.evidence[1].reportedAt))<=20*60_000))
const timestamp=z.string().datetime()
const quantSource={
  asOf:timestamp,
  ...provenance,
  source:z.string().min(1).max(100).regex(/^[^<>\r\n]+$/).refine(s=>!!s.trim()),
  sourceUrl:z.string().url().max(1024).refine(s=>{
    try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&!u.hash&&(!u.search||freeDataHost(u.hostname))}catch{return false}
  }),
}
const metricValue=z.number().finite().min(-1_000_000).max(1_000_000)
const researchMetric=z.discriminatedUnion("metric",[
  z.object({...quantSource,symbol:ticker,metric:z.literal("target"),value:metricValue.positive()}).strict(),
  z.object({...quantSource,symbol:ticker,metric:z.literal("rating"),value:z.string().min(1).max(64).regex(/^[^<>\r\n]+$/).refine(s=>!!s.trim())}).strict(),
  z.object({...quantSource,symbol:ticker,metric:z.literal("analysts"),value:z.number().int().min(1).max(1000)}).strict(),
  z.object({...quantSource,symbol:ticker,metric:z.literal("trailingPE"),value:metricValue.positive()}).strict(),
  z.object({...quantSource,symbol:ticker,metric:z.literal("forwardPE"),value:metricValue.positive()}).strict(),
  z.object({...quantSource,symbol:ticker,metric:z.literal("eps"),value:metricValue,periodEnd:date.optional()}).strict(),
])
const tickerResearch=z.object({
  symbol:ticker,
  quote:z.object({...quantSource,value:z.number().finite().positive().max(10_000_000),kind:z.enum(["trade","observation","report","last-verified"])}).strict().optional(),
  metrics:z.array(researchMetric).max(6),
}).strict().refine(row=>row.metrics.every(m=>m.symbol===row.symbol)&&new Set(row.metrics.map(m=>m.metric)).size===row.metrics.length)
const lastVerifiedMarket=z.object({
  capturedAt:timestamp,
  pricing:z.array(pricingRow).max(19),
  reportedTape:z.array(reportedMove).max(24),
  lateCaptureAt:z.string().datetime().optional(),
  hygiene:hygiene.optional(),
}).strict()
const brief=z.object({
  grid:gridSchema.optional(),
  flagship:flagship.optional(),pricing:z.array(pricingRow).max(19).optional(),pricingCapturedAt:z.string().datetime().optional(),reportedTape:z.array(reportedMove).max(24).optional(),
  quant:z.array(tickerResearch).max(24).optional(),lastVerifiedMarket:lastVerifiedMarket.optional(),
  lateCaptureAt:z.string().datetime().optional(),hygiene:hygiene.optional(),
  executive:fullStory,market:z.array(fullStory).min(1).max(7),outlook:z.array(fullStory).min(1).max(5),
  secAnalysis:z.array(z.object({url,whatChanged:prose(550).refine(s=>s.trim().length>=30),whyItMatters:prose(550).refine(s=>s.trim().length>=30),whatToWatch:prose(550).refine(s=>s.trim().length>=30).optional()}).strict()).max(8),
  podcast,
}).strict()
const eastern=new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"})
export const researchEditionSchema=z.object({schemaVersion:z.literal(1),editionId:z.string(),sessionDate:date,capturedAt:z.string().datetime(),
  research:z.object({mode:z.literal("public-source"),stories:z.array(story).max(8),cards:z.array(card).max(8),filings:z.array(filing).max(16),limitations:z.array(z.string().min(1).max(240)).min(1).max(8),brief:brief.optional()}).strict()
}).strict().refine(ed=>ed.editionId==="white80-"+ed.sessionDate&&eastern.format(new Date(ed.capturedAt))===ed.sessionDate&&!!(ed.research.stories.length||ed.research.cards.length||ed.research.filings.length)&&ed.research.filings.every(f=>f.date<=ed.sessionDate)&&new Set(ed.research.cards.map(c=>c.ticker)).size===ed.research.cards.length&&ed.research.cards.every(c=>c.sources.every(s=>ed.research.filings.some(f=>f.ticker===c.ticker&&f.url===s.url))))
  .refine(ed=>!ed.research.brief?.grid||eastern.format(new Date(ed.research.brief.grid.capturedAt))===ed.sessionDate)
  .refine(({research:r})=>!r.brief||(r.stories.length>0&&r.stories.length<=6&&r.stories.every(s=>fullStory.safeParse(s).success)&&r.cards.length>0&&r.cards.every(c=>c.why.trim().length>=25&&[c.bullCase,c.bearCase,c.invalidation].every(s=>s.trim().length>=20))&&new Set(r.brief.secAnalysis.map(a=>a.url)).size===r.brief.secAnalysis.length&&r.brief.secAnalysis.every(a=>r.filings.some(f=>f.url===a.url))))
  .refine(({research:r})=>{
    const b=r.brief,f=b?.flagship
    if(!b||!f)return true // Keep older saved editions readable.
    const unique=(xs:string[])=>new Set(xs.map(x=>x.trim().toLowerCase())).size===xs.length
    const text=[b.executive.summary,...[b.market,r.stories,b.outlook,f.catalysts,f.rotation].flatMap(rows=>rows.map(s=>s.summary)),
      f.verdict.call.summary,f.verdict.flip,f.vibe.headline.summary,f.vibe.contrarian,
      ...r.cards.flatMap(c=>[c.why,c.bullCase,c.bearCase,c.invalidation]),...f.signals.flatMap(s=>[s.setup,s.trigger,s.risk]),
      ...b.secAnalysis.flatMap(a=>[a.whatChanged,a.whyItMatters,a.whatToWatch??""])]
    const words=[...new Set(text.map(x=>x.trim().toLowerCase().replace(/\s+/g," ")))].reduce((n,x)=>n+(x.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length??0),0)
    return b.market.length>=3&&b.outlook.length>=2&&r.stories.length>=2&&r.cards.length>=2&&words>=950&&
      [f.catalysts,f.rotation].every(rows=>unique(rows.map(s=>s.title)))&&unique(f.signals.map(s=>s.ticker))&&
      b.secAnalysis.every(a=>!!a.whatToWatch)
  })
  .superRefine((ed,ctx)=>{
    const rows=ed.research.brief?.pricing
    if(!rows)return
    const reject=(...path:(number|string)[])=>ctx.addIssue({
      code:z.ZodIssueCode.custom,path:["research","brief",...path],message:"Invalid pricing observation",
    })
    const captured=Date.parse(ed.research.brief?.pricingCapturedAt??ed.capturedAt),day=Date.parse(ed.sessionDate+"T00:00:00Z")
    if(!Number.isFinite(captured)||captured<Date.parse(ed.capturedAt)||eastern.format(new Date(captured))!==ed.sessionDate)
      return reject("pricingCapturedAt")
    const etClock=new Intl.DateTimeFormat("en-GB",{timeZone:"America/New_York",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})
    const keys=new Set<string>()
    rows.forEach((row,index)=>{
      const key=row.kind+"/"+row.symbol
      if(keys.has(key))reject("pricing",index,"symbol")
      keys.add(key)
      if(row.kind==="treasury"||row.kind==="retail-fuel"){
        const age=(day-Date.parse(row.asOf+"T00:00:00Z"))/86_400_000
        if(!(age>=1&&age<=(row.kind==="treasury"?7:10)))reject("pricing",index,"asOf")
        return
      }
      if(row.reference){
        const age=(day-Date.parse(row.reference.date+"T00:00:00Z"))/86_400_000
        if(!(age>=1&&age<=7))reject("pricing",index,"reference","date")
      }
      const seen=new Date(row.asOf)
      if(!(+seen<=captured&&captured-+seen<=30*60_000&&eastern.format(seen)===ed.sessionDate&&
        (row.kind==="futures-trade"||(etClock.format(seen)>="04:00"&&etClock.format(seen)<"09:30"))))
        reject("pricing",index,"asOf")
    })
  })
  .refine(ed=>{
    const rows=ed.research.brief?.reportedTape
    if(!rows)return true
    const capture=Date.parse(ed.research.brief?.pricingCapturedAt??ed.capturedAt)
    return new Set(rows.map(r=>r.symbol+"/"+r.unit)).size===rows.length&&rows.every(r=>r.evidence.every(e=>{
      const t=new Date(e.reportedAt)
      const source=new URL(e.url)
      const early=source.hostname==="thecompanychronicle.com"&&source.pathname.startsWith("/story/before-the-bell-")
      if((e.publisher==="The Company Chronicle")!==early)return false
      const clock=new Intl.DateTimeFormat("en-GB",{timeZone:"America/New_York",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(t)
      return clock>="04:00"&&clock<"09:30"&&+t<=capture&&capture-+t<=(early?150:90)*60_000&&eastern.format(t)===ed.sessionDate
    }))
  },{path:["research","brief","reportedTape"]})
  .refine(ed=>{
    const b=ed.research.brief
    if(!b?.quant&&!b?.lastVerifiedMarket)return true // Existing archive rows keep their original validation.
    const capture=Date.parse(b.pricingCapturedAt??ed.capturedAt)
    if(!Number.isFinite(capture)||capture<Date.parse(ed.capturedAt)||eastern.format(capture)!==ed.sessionDate)return false
    const observedBy=(asOf:string,cutoff:number)=>Date.parse(asOf)<=cutoff
    if(b.quant){
      if(new Set(b.quant.map(r=>r.symbol)).size!==b.quant.length)return false
      for(const {quote,metrics} of b.quant){
        if(metrics.some(m=>!observedBy(m.asOf,capture)))return false
        if(!quote)continue
        const observed=Date.parse(quote.asOf)
        if(!Number.isFinite(observed)||observed>capture)return false
        if(quote.kind==="last-verified"?observed===capture:eastern.format(observed)!==ed.sessionDate)return false
      }
    }
    const old=b.lastVerifiedMarket
    if(!old)return true
    const cutoff=Date.parse(old.capturedAt)
    if(!(cutoff<capture))return false
    const snapshotDate=eastern.format(cutoff)
    return new Set(old.pricing.map(r=>r.kind+"/"+r.symbol)).size===old.pricing.length&&
      old.pricing.every(r=>(r.asOf.includes("T")?observedBy(r.asOf,cutoff):r.asOf<=snapshotDate)&&
        (!r.reference||r.reference.date<snapshotDate))&&
      new Set(old.reportedTape.map(r=>r.symbol+"/"+r.unit)).size===old.reportedTape.length&&
      old.reportedTape.every(r=>r.evidence.every(e=>observedBy(e.reportedAt,cutoff)))
  },{path:["research","brief"],message:"Invalid quantitative or archived evidence"})
export const fullResearchEditionSchema=researchEditionSchema.refine(ed=>!!ed.research.brief&&ed.research.brief.secAnalysis.every(a=>!!a.whatToWatch))
export const DATA_UNAVAILABLE="data unavailable"
export function isDataUnavailable(value:unknown):boolean{
  return typeof value==="string"&&value.trim().toLowerCase()===DATA_UNAVAILABLE
}
export function isPricingUnavailable(note:string):boolean{
  return note.startsWith("Pricing unavailable")
}
export function targetProviderLabel(source:string|undefined,fallback:string):string{
  return source==="Yahoo Finance consensus"?source:fallback
}
export const marketSessionLabel={
  premarket:"Premarket",regular:"Regular session","after-hours":"After hours","prior-close":"Prior close",close:"Close",overnight:"Overnight",
} as const satisfies Record<z.infer<typeof marketSession>,string>
export function emptySignalsNote(limitations:readonly string[]):string{
  return limitations.find(note=>note.includes("No additional signals today"))??"No additional signals today."
}
export type ResearchEdition=z.infer<typeof researchEditionSchema>
export type TickerResearch=z.infer<typeof tickerResearch>
export const storedEditionSchema=z.union([researchEditionSchema,morningEditionSchema])
