import assert from "node:assert/strict"
import {test} from "node:test"
import {storedEditionSchema,researchEditionSchema,fullResearchEditionSchema,isDataUnavailable,isPricingUnavailable,targetProviderLabel,emptySignalsNote,marketSessionLabel} from "../lib/research-edition"
const source={url:"https://www.sec.gov/Archives/edgar/data/1/test.htm",title:"Issuer filing",source:"SEC EDGAR"}
const sample={schemaVersion:1,editionId:"white80-2026-11-27",sessionDate:"2026-11-27",capturedAt:"2026-11-27T13:00:00.000Z",research:{mode:"public-source",stories:[],cards:[{ticker:"TEST",why:"Filing published",bullCase:"Demand could rise",bearCase:"Demand may fade",invalidation:"Weak guidance",sources:[source]}],filings:[{...source,ticker:"TEST",date:"2026-11-26",form:"8-K"}],limitations:["No live quotes"]}}
test("public-source edition contains no fabricated quote fields",()=>{assert.equal(storedEditionSchema.safeParse(sample).success,true);assert.equal(researchEditionSchema.safeParse({...sample,research:{...sample.research,cards:[{...sample.research.cards[0],why:"Trades at $99"}]}}).success,false);assert.equal(researchEditionSchema.safeParse({...sample,research:{...sample.research,filings:[]}}).success,false)})
test("prose accepts prior-session sizing tokens and still rejects money, bare percents and urls",()=>{
  const edition=(why:string)=>({...sample,research:{...sample.research,cards:[{...sample.research.cards[0],why}]}})
  const issues=(body:unknown)=>{const parsed=researchEditionSchema.safeParse(body);return parsed.success?"":parsed.error.issues.map(issue=>issue.path.join(".")+" "+issue.message).join("; ")}
  const sized=edition("Chips led as NVDA -5.5% and AMD +2.1% moved.")
  assert.equal(researchEditionSchema.safeParse(sized).success,true,issues(sized))
  assert.equal(researchEditionSchema.safeParse(sized).success,true,"sizing token check must be repeatable")
  for(const why of ["$5","up 5%","Read https://example.com/note"])assert.equal(researchEditionSchema.safeParse(edition(why)).success,false,why)
})

import {ingestMorningEdition} from "../lib/morning-ingest"
const narrative={title:"HBM3E and demand",summary:"The issuer identifies a shift in capacity allocation for memory.",sources:[source]}
const full={...sample,research:{...sample.research,stories:[narrative],cards:[{...sample.research.cards[0],why:"The filing describes a shift in capacity allocation.",bullCase:"More capacity could improve delivery deadlines.",bearCase:"Inventory may rise ahead of customer demand.",invalidation:"A delayed deployment would undermine the thesis."}],brief:{executive:narrative,market:[narrative],outlook:[narrative],secAnalysis:[{url:source.url,whatChanged:"Management documented a change in reporting scope.",whyItMatters:"The change makes comparisons with prior filings less direct."}],podcast:{kind:"episode",url:"https://open.spotify.com/episode/4Zd2pl9Wn9lMF9xAAASPYW"}}}}
test("full editions require an AI story, a Rocket card, anchored analysis when present and a safe podcast link",()=>{
 assert.equal(researchEditionSchema.safeParse(full).success,true)
 for(const research of [
   {...full.research,stories:[]},
   {...full.research,cards:[]},
   {...full.research,brief:{...full.research.brief,market:[]}},
   {...full.research,brief:{...full.research.brief,secAnalysis:[{...full.research.brief.secAnalysis[0],url:"https://www.sec.gov/other"}]}},
   {...full.research,brief:{...full.research.brief,podcast:{kind:"episode",url:"https://open.spotify.com.invalid/episode/4Zd2pl9Wn9lMF9xAAASPYW"}}},
 ])assert.equal(researchEditionSchema.safeParse({...full,research}).success,false)
})
const noMaterial={...full,research:{...full.research,brief:{...full.research.brief,secAnalysis:[]}}}
const withWatch={...full,research:{...full.research,brief:{...full.research.brief,secAnalysis:[{...full.research.brief.secAnalysis[0],whatToWatch:"Look for an updated comparison table in the next quarterly filing."}]}}}
test("archives remain readable and new filing analysis needs a concrete follow-up field",()=>{
 assert.equal(storedEditionSchema.safeParse(full).success,true)
 assert.equal(fullResearchEditionSchema.safeParse(full).success,false)
 assert.equal(fullResearchEditionSchema.safeParse(withWatch).success,true)
 assert.equal(fullResearchEditionSchema.safeParse(noMaterial).success,true)
})
test("authenticated production dry run validates and never inserts or reads",async()=>{
 const secret="test-secret-".repeat(4)
 const dep={secret,now:()=>new Date("2026-11-27T13:15:00Z"),insert:async()=>{throw Error("Unexpected insert")},existingHash:async()=>{throw Error("Unexpected read")}}
 const req=(body:unknown,token=secret)=>new Request("https://www.white80.io/api/internal/morning-edition",{method:"PUT",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify(body)})
 const ok=await ingestMorningEdition(req(withWatch),dep,{validateOnly:true})
 assert.equal(ok.status,200)
 assert.match((await ok.json()).canonicalSha256,/^[0-9a-f]{64}$/)
 assert.equal((await ingestMorningEdition(req(sample),dep,{validateOnly:true})).status,422)
 assert.equal((await ingestMorningEdition(req(full),dep,{validateOnly:true})).status,422)
 assert.equal((await ingestMorningEdition(req(noMaterial),dep,{validateOnly:true})).status,200)
 assert.equal((await ingestMorningEdition(req(full,"wrong"),dep,{validateOnly:true})).status,401)
})

test("flagship gate enforces editorial coverage and depth without breaking older editions",()=>{
 const words=(label:string)=>label+" "+("Investors need to distinguish customer demand from the practical timing of shipments and the risks of execution. ").repeat(3).trim()
 const focus=(title:string)=>({title,summary:words(title),sources:[source]})
 const rows=(prefix:string,n:number)=>Array.from({length:n},(_,i)=>focus(prefix+" "+i))
 const alt={...source,url:"https://www.sec.gov/Archives/edgar/data/2/second.htm",ticker:"ALT",date:"2026-11-26",form:"8-K"}
 const trade=(sym:string,src:typeof source)=>({ticker:sym,why:words(sym+" setup"),bullCase:words(sym+" bull view"),bearCase:words(sym+" bear view"),invalidation:words(sym+" invalidation"),sources:[src]})
 const signal=(ticker:string)=>({ticker,setup:words(ticker+" watch"),trigger:words(ticker+" trigger"),risk:words(ticker+" risk"),sources:[source]})
 const flagship={catalysts:rows("Catalyst",3),rotation:rows("Sector",3),verdict:{stance:"Mixed",call:focus("The call"),flip:words("The falsifier")},vibe:{headline:focus("Vibe"),contrarian:words("Contrarian read")},signals:[signal("TEST"),signal("ALT")]}
 const ed={...full,research:{...full.research,filings:[...full.research.filings,alt],cards:[trade("TEST",source),trade("ALT",alt)],stories:rows("AI",2),brief:{...full.research.brief,market:rows("Market",3),outlook:rows("Outlook",2),secAnalysis:[],flagship}}}
 assert.equal(researchEditionSchema.safeParse(ed).success,true)
 const one={...ed,research:{...ed.research,brief:{...ed.research.brief,flagship:{...flagship,signals:[flagship.signals[0]]}}}}
 const note="No additional signals today. Publish gates removed the watchlist signals."
 const none={...ed,research:{...ed.research,limitations:[...ed.research.limitations,note],brief:{...ed.research.brief,flagship:{...flagship,signals:[]}}}}
 const issues=(body:unknown)=>{const parsed=researchEditionSchema.safeParse(body);return parsed.success?"":parsed.error.issues.map(issue=>issue.path.join(".")+" "+issue.message).join("; ")}
 assert.equal(researchEditionSchema.safeParse(one).success,true,issues(one))
 assert.equal(researchEditionSchema.safeParse(none).success,true,issues(none))
 assert.equal(researchEditionSchema.safeParse({...ed,research:{...ed.research,brief:{...ed.research.brief,flagship:{...flagship,signals:[]}}}}).success,true)
 assert.equal(emptySignalsNote(none.research.limitations),note)
 assert.equal(emptySignalsNote(["No live quotes"]),"No additional signals today.")
 assert.equal(researchEditionSchema.safeParse({...ed,research:{...ed.research,brief:{...ed.research.brief,flagship:{...flagship,signals:Array.from({length:7},(_,i)=>signal("S"+i))}}}}).success,false)
 assert.equal(researchEditionSchema.safeParse(full).success,true)
})

const metricSource={asOf:"2026-11-26T17:30:00Z",source:"Consensus feed",sourceUrl:"https://research.example.com/test"}
const liveQuote={...metricSource,asOf:"2026-11-27T12:57:00Z",kind:"report",value:80}
const quant=[{symbol:"TEST",quote:liveQuote,metrics:[
  {...metricSource,symbol:"TEST",metric:"target",value:100},
  {...metricSource,symbol:"TEST",metric:"rating",value:"Moderate Buy"},
  {...metricSource,symbol:"TEST",metric:"analysts",value:12},
  {...metricSource,symbol:"TEST",metric:"trailingPE",value:19.5},
  {...metricSource,symbol:"TEST",metric:"forwardPE",value:15.25},
  {...metricSource,symbol:"TEST",metric:"eps",value:-0.25,periodEnd:"2026-12-31"},
]}]
const pastMarket={capturedAt:"2026-11-25T13:00:00Z",pricing:[{
  symbol:"ES",label:"S&P 500 futures",value:6600,unit:"points",kind:"futures-trade",asOf:"2026-11-25T12:58:00Z",
  reference:{value:6580,date:"2026-11-24",kind:"prior-settlement"},source:"CME",sourceUrl:"https://www.cmegroup.com/markets/equities.html",
}],reportedTape:[{
  symbol:"TEST",label:"Test shares",value:75,unit:"usd",approximate:false,
  evidence:[{publisher:"Reuters",url:"https://www.reuters.com/markets/example/",reportedAt:"2026-11-25T12:55:00Z",timeKind:"observation"}],
}]}
const withMarket=(extras:Record<string,unknown>)=>({...noMaterial,research:{...noMaterial.research,brief:{...noMaterial.research.brief,...extras}}})

test("ticker research and the dated market snapshot are optional and survive both schema paths",()=>{
  const archived=researchEditionSchema.parse(noMaterial)
  assert.deepEqual(archived,noMaterial)
  const current=withMarket({quant,lastVerifiedMarket:pastMarket})
  assert.deepEqual(fullResearchEditionSchema.parse(current),current)
  assert.deepEqual(storedEditionSchema.parse(current),current)
  const fallback=withMarket({quant:[{symbol:"TEST",quote:{...liveQuote,kind:"last-verified",asOf:pastMarket.capturedAt},metrics:[]}],lastVerifiedMarket:pastMarket})
  assert.deepEqual(researchEditionSchema.parse(fallback),fallback)
  assert.equal(researchEditionSchema.safeParse(withMarket({quant:[{symbol:"TEST",metrics:[]}]})).success,true)
  assert.equal(researchEditionSchema.safeParse(withMarket({quant:[{symbol:"TEST",metrics:[{...metricSource,symbol:"TEST",metric:"eps",value:0}]}]})).success,true)
})

test("ticker and snapshot schemas reject wrong types, future data, unsafe links and unknown keys",()=>{
  const row=quant[0],target=row.metrics[0]
  for(const bad of [
    {quant:[row,row]},
    {quant:[{...row,upside:25}]},
    {quant:[{...row,quote:{...liveQuote,value:0}}]},
    {quant:[{...row,quote:{...liveQuote,asOf:"2026-11-26T12:57:00Z"}}]},
    {quant:[{...row,quote:{...liveQuote,sourceUrl:"https://user:secret@research.example.com/test"}}]},
    {quant:[{...row,metrics:[target,target]}]},
    {quant:[{...row,metrics:[{...target,symbol:"OTHER"}]}]},
    {quant:[{...row,metrics:[{...target,value:"100"}]}]},
    {quant:[{...row,metrics:[{...target,periodEnd:"2026-12-31"}]}]},
    {quant:[{...row,metrics:[{...target,metric:"eps",periodEnd:"2026-11-31"}]}]},
    {quant:[{...row,metrics:[{...target,metric:"analysts",value:2.5}]}]},
    {quant:[{...row,metrics:[{...target,asOf:"2026-11-27T13:01:00Z"}]}]},
    {quant,pricingCapturedAt:"2026-11-27T12:59:00Z"},
    {lastVerifiedMarket:{...pastMarket,capturedAt:"2026-11-27T13:00:00Z"}},
    {lastVerifiedMarket:{...pastMarket,pricing:[{...pastMarket.pricing[0],asOf:"2026-11-25T13:01:00Z"}]}},
    {lastVerifiedMarket:{...pastMarket,reportedTape:[{...pastMarket.reportedTape[0],evidence:[{...pastMarket.reportedTape[0].evidence[0],url:"http://www.reuters.com/markets/example/"}]}]}},
    {lastVerifiedMarket:{...pastMarket,current:true}},
  ])assert.equal(storedEditionSchema.safeParse(withMarket(bad)).success,false,JSON.stringify(bad))
})

const yahooChart="https://query1.finance.yahoo.com/v8/finance/chart/TEST?interval=1m&range=5d&includePrePost=true&events=div%2Csplits"
const treasuryCsv="https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/2026/all?type=daily_treasury_yield_curve&field_tdr_date_value=2026&page&_format=csv"
const provenanceEdition=withMarket({
  lateCaptureAt:"2026-11-27T13:00:00.000Z",
  hygiene:{stale:true,notes:["data unavailable"]},
  pricingCapturedAt:"2026-11-27T13:00:00.000Z",
  pricing:[
    {symbol:"SPY",label:"SPY · S&P 500 ETF",value:500.12,unit:"usd",kind:"premarket-trade",asOf:"2026-11-27T12:55:00.000Z",
      reference:{value:498,date:"2026-11-26",kind:"prior-close"},source:"Yahoo Finance",sourceUrl:yahooChart,
      retrievedAt:"2026-11-27T13:00:00.000Z",session:"premarket",hygiene:"data unavailable",lateCaptureAt:"2026-11-27T13:00:00.000Z"},
    {symbol:"US10Y",label:"U.S. Treasury 10-year (stale curve, expected 2026-11-20)",value:4.1,unit:"percent",kind:"treasury",asOf:"2026-11-20",
      source:"treasury.gov",sourceUrl:treasuryCsv,retrievedAt:"2026-11-27T13:00:00.000Z",session:"close",stale:true,expectedAsOf:"2026-11-20"},
  ],
  quant:[{symbol:"TEST",quote:{...liveQuote,kind:"trade",source:"Yahoo Finance",sourceUrl:yahooChart,retrievedAt:"2026-11-27T13:00:00.000Z",session:"premarket"},
    metrics:[{...metricSource,symbol:"TEST",metric:"target",value:100,source:"Yahoo Finance consensus",sourceUrl:"https://finance.yahoo.com/quote/TEST/analysis",retrievedAt:"2026-11-26T18:00:00.000Z"}]}],
})
const degraded={...provenanceEdition,research:{...provenanceEdition.research,limitations:[...provenanceEdition.research.limitations,"Pricing unavailable: missing a sourced premarket stock/ETF dollar price.","data unavailable"]}}

test("old editions still validate and new provenance fields stay optional",async()=>{
  assert.equal(storedEditionSchema.safeParse(noMaterial).success,true)
  assert.equal(fullResearchEditionSchema.safeParse(withMarket({quant})).success,true)
  assert.equal(isDataUnavailable("Data unavailable"),true)
  assert.equal(isPricingUnavailable(degraded.research.limitations[1]),true)
  assert.equal(targetProviderLabel("Yahoo Finance consensus","Consensus target"),"Yahoo Finance consensus")
  for(const schema of [researchEditionSchema,fullResearchEditionSchema,storedEditionSchema]){
    const parsed=schema.safeParse(degraded)
    assert.equal(parsed.success,true,parsed.success?"":parsed.error.issues.map(issue=>issue.path.join(".")+" "+issue.message).join("; "))
  }
  const older=structuredClone(degraded) as unknown as {research:{brief:{pricing:Array<Record<string,unknown>>}}}
  const treasury=older.research.brief.pricing.find(row=>row.kind==="treasury")
  if(!treasury)throw new Error("missing treasury row")
  treasury.asOf="2026-11-19"
  assert.equal(researchEditionSchema.safeParse(older).success,false)
  const secret="test-secret-".repeat(4)
  const dep={secret,now:()=>new Date("2026-11-27T13:15:00Z"),insert:async()=>{throw Error("Unexpected insert")},existingHash:async()=>{throw Error("Unexpected read")}}
  const req=(body:unknown)=>new Request("https://www.white80.io/api/internal/morning-edition",{method:"PUT",headers:{authorization:"Bearer "+secret,"content-type":"application/json"},body:JSON.stringify(body)})
  assert.equal((await ingestMorningEdition(req(noMaterial),dep,{validateOnly:true})).status,200)
  assert.equal((await ingestMorningEdition(req(degraded),dep,{validateOnly:true})).status,200)
})

test("an overnight futures print and quote session are accepted and labeled",()=>{
  assert.equal(marketSessionLabel.overnight,"Overnight")
  const overnight=structuredClone(degraded) as unknown as {research:{brief:{pricing:Array<Record<string,unknown>>;quant:Array<{quote:Record<string,unknown>}>}}}
  overnight.research.brief.pricing.push({
    symbol:"ES",label:"S&P 500 futures",value:6600,unit:"points",kind:"futures-trade",asOf:"2026-11-27T12:50:00.000Z",
    reference:{value:6580,date:"2026-11-26",kind:"prior-settlement"},source:"Yahoo Finance",
    sourceUrl:"https://query1.finance.yahoo.com/v8/finance/chart/ES=F?interval=1m&range=5d",session:"overnight",
  })
  overnight.research.brief.quant[0].quote.session="overnight"
  for(const schema of [researchEditionSchema,fullResearchEditionSchema,storedEditionSchema]){
    const parsed=schema.safeParse(overnight)
    assert.equal(parsed.success,true,parsed.success?"":parsed.error.issues.map(issue=>issue.path.join(".")+" "+issue.message).join("; "))
  }
  const rejected=structuredClone(overnight)
  rejected.research.brief.pricing.at(-1)!.session="globex"
  assert.equal(researchEditionSchema.safeParse(rejected).success,false)
})

test("Dec 28 regression: log the expired row path only and keep the 30-minute gate",async()=>{
  const row={symbol:"SPY",label:"Private test value",value:501,kind:"premarket-trade",unit:"usd",
    source:"Yahoo Finance",sourceUrl:yahooChart,session:"premarket",asOf:"2026-11-27T12:29:59.999Z"}
  const edition=()=>withMarket({pricingCapturedAt:"2026-11-27T13:00:00.000Z",pricing:[row]})
  const secret="offline".repeat(6)
  const dep={secret,now:()=>new Date("2026-11-27T13:01Z"),insert:async()=>{throw Error("Unexpected insert")},existingHash:async()=>{throw Error("Unexpected read")}}
  const request=()=>new Request("https://offline.invalid",{method:"PUT",headers:{authorization:"Bearer "+secret,"content-type":"application/json"},body:JSON.stringify(edition())})
  const logs:unknown[]=[]
  const log=console.error
  try{
    console.error=(...items)=>logs.push(items)
    const result=await ingestMorningEdition(request(),dep,{validateOnly:true})
    assert.equal(result.status,422)
    assert.deepEqual(await result.json(),{error:"Invalid edition schema"})
    assert.deepEqual(logs,[["Invalid edition schema",[{field:"research.brief.pricing.0.asOf",code:"custom"}]]])
    row.asOf="2026-11-27T12:30:00.000Z"
    assert.equal((await ingestMorningEdition(request(),dep,{validateOnly:true})).status,200)
  }finally{console.error=log}
})
