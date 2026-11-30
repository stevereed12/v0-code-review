import assert from "node:assert/strict"
import {test} from "node:test"
import {storedEditionSchema,researchEditionSchema} from "../lib/research-edition"
const source={url:"https://www.sec.gov/Archives/edgar/data/1/test.htm",title:"Issuer filing",source:"SEC EDGAR"}
const sample={schemaVersion:1,editionId:"white80-2026-11-27",sessionDate:"2026-11-27",capturedAt:"2026-11-27T13:00:00.000Z",research:{mode:"public-source",stories:[],cards:[{ticker:"TEST",why:"Filing published",bullCase:"Demand could rise",bearCase:"Demand may fade",invalidation:"Weak guidance",sources:[source]}],filings:[{...source,ticker:"TEST",date:"2026-11-26",form:"8-K"}],limitations:["No live quotes"]}}
test("public-source edition contains no fabricated quote fields",()=>{assert.equal(storedEditionSchema.safeParse(sample).success,true);assert.equal(researchEditionSchema.safeParse({...sample,research:{...sample.research,cards:[{...sample.research.cards[0],why:"Trades at $99"}]}}).success,false);assert.equal(researchEditionSchema.safeParse({...sample,research:{...sample.research,filings:[]}}).success,false)})
