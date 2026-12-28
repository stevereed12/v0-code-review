import { z } from "zod"

const core=["GEV","VRT","VST","CEG","TLN","CCJ","OKLO"]
const ticker=z.enum(["GEV","VRT","VST","CEG","TLN","CCJ","OKLO","BE","UEC","SMR"])
const text=(n:number)=>z.string().min(1).max(n).refine(s=>!/[<>]|https?:/i.test(s))
const hosts={"SEC EDGAR":"www.sec.gov",PJM:"insidelines.pjm.com","Federal Register":"www.federalregister.gov","Yahoo Finance":"finance.yahoo.com"}
const https=z.string().max(600).url().refine(s=>{
  try {const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port}
  catch{return false}
})
const parsed=(s:string)=>URL.canParse(s)?new URL(s):undefined
const angle=z.enum(["supply","auction","credit","order","financing","license","shortfall"])
const index=z.number().int().min(0).max(3)
const daily=z.object({
  pulse:text(340),focus:index.optional(),plays:z.array(z.object({
    symbol:ticker,evidence:index,label:text(50),why:text(280),confirm:text(180),risk:text(180)
  }).strict()).max(2)
}).strict()
const event=z.object({
  angle:angle.optional(),
  date:z.string().regex(/^\d{4}-\d\d-\d\d$/),symbols:z.array(ticker).min(1).max(10),
  title:text(240),watch:text(240),url:https,source:z.enum(["SEC EDGAR","PJM","Federal Register","Yahoo Finance"])
}).strict().refine(e=>parsed(e.url)?.hostname===hosts[e.source]&&
  (!e.angle||(e.angle==="shortfall"?e.source==="PJM":e.source==="SEC EDGAR"&&e.symbols.length===1))&&
  (e.source!=="SEC EDGAR"||/^\/Archives\/edgar\/data\/\d+\/\d{18}\/[\w.-]+$/.test(parsed(e.url)?.pathname??"")))
const link=z.object({label:text(120),url:https}).strict()
const row=z.object({
  symbol:ticker,price:z.string().regex(/^(?:\$[\d]{1,8}\.\d\d|Price unavailable)$/),
  change:z.string().regex(/^(?:[+-]?\d+\.\d\d%)?$/),session:z.enum(["Prior close","Premarket","No verified quote"]),
  refs:z.array(link).max(3)
}).strict().refine(r=>{
  if(r.session==="No verified quote")return r.price==="Price unavailable"&&!r.change&&!r.refs.length
  if(!r.refs.length||r.price==="Price unavailable"||Number(r.price.slice(1))<=0)return false
  if(r.session==="Premarket"&&!r.refs.some(x=>/^(Yahoo|Nasdaq) trade \d{1,2}:\d\d (AM|PM) PT$/.test(x.label)))return false
  if(r.session==="Prior close"&&(r.change||r.refs.length!==1||!r.refs[0].label.includes(" close ")))return false
  if(r.change&&!r.refs.some(x=>x.label.includes(" close ")))return false
  return r.refs.every(x=>{
    const u=parsed(x.url)
    if(!u)return false
    return (u.hostname==="api.nasdaq.com"&&u.pathname==="/api/quote/"+r.symbol+"/info")||
      (["query1.finance.yahoo.com","query2.finance.yahoo.com"].includes(u.hostname)&&u.pathname==="/v8/finance/chart/"+r.symbol)
  })
})
export const gridSchema=z.object({
  daily:daily.optional(),capturedAt:z.string().datetime(),rows:z.array(row).min(7).max(10),lead:text(340),weekly:text(340).optional(),
  events:z.array(event).max(4),rate:link.refine(r=>parsed(r.url)?.hostname==="home.treasury.gov").optional(),
  disclosure:text(480).refine(s=>s.endsWith("Not investment advice."))
}).strict().refine(g=>{
  const names=new Set<string>(g.rows.map(r=>r.symbol))
  const d=g.daily
  if(d){
    if(d.focus!==undefined){
      const e=g.events[d.focus]
      if(!e||g.lead.replace(/^Continuing story · /,"")!==(e.symbols.length===1?e.symbols[0]+" · ":"")+e.title)return false
    }
    if(new Set(d.plays.map(p=>p.symbol)).size!==d.plays.length)return false
    if(d.plays.some(p=>{
      const e=g.events[p.evidence],r=g.rows.find(row=>row.symbol===p.symbol)
      return !r||r.session==="No verified quote"||!e?.angle||e.source!=="SEC EDGAR"||e.symbols[0]!==p.symbol
    }))return false
  }
  return names.size===g.rows.length&&core.every(s=>names.has(s))&&
    g.rows.every(r=>core.includes(r.symbol)||Math.abs(parseFloat(r.change))>=2)&&
    g.events.every(e=>e.symbols.every(s=>names.has(s))&&e.date<=g.capturedAt.slice(0,10))
})
export type Grid=z.infer<typeof gridSchema>
