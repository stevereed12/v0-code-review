import assert from "node:assert/strict"
import {test} from "node:test"
import {storedEditionSchema,researchEditionSchema,fullResearchEditionSchema} from "../lib/research-edition"
const source={url:"https://www.sec.gov/Archives/edgar/data/1/test.htm",title:"Issuer filing",source:"SEC EDGAR"}
const sample={schemaVersion:1,editionId:"white80-2026-11-27",sessionDate:"2026-11-27",capturedAt:"2026-11-27T13:00:00.000Z",research:{mode:"public-source",stories:[],cards:[{ticker:"TEST",why:"Filing published",bullCase:"Demand could rise",bearCase:"Demand may fade",invalidation:"Weak guidance",sources:[source]}],filings:[{...source,ticker:"TEST",date:"2026-11-26",form:"8-K"}],limitations:["No live quotes"]}}
test("public-source edition contains no fabricated quote fields",()=>{assert.equal(storedEditionSchema.safeParse(sample).success,true);assert.equal(researchEditionSchema.safeParse({...sample,research:{...sample.research,cards:[{...sample.research.cards[0],why:"Trades at $99"}]}}).success,false);assert.equal(researchEditionSchema.safeParse({...sample,research:{...sample.research,filings:[]}}).success,false)})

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
 assert.equal(researchEditionSchema.safeParse({...ed,research:{...ed.research,brief:{...ed.research.brief,flagship:{...flagship,signals:[flagship.signals[0]]}}}}).success,false)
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
