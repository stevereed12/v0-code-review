import {z} from "zod"
import {morningEditionSchema} from "./morning-edition"
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+"T12:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s})
const ticker=z.string().regex(/^[A-Z][A-Z0-9.-]{0,9}$/)
const url=z.string().url().max(2048).refine(s=>{try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&["sec.gov","bls.gov","bea.gov","federalreserve.gov","treasury.gov","census.gov","eia.gov","ismworld.org","cmegroup.com","cboe.com","nyse.com","nist.gov","energy.gov","nvidia.com","amd.com","intel.com","tsmc.com","asml.com","microsoft.com","blog.google","deepmind.google","openai.com","anthropic.com","arxiv.org"].some(d=>u.hostname===d||u.hostname.endsWith("."+d))}catch{return false}})
const source=z.object({url,title:z.string().min(1).max(300),source:z.string().min(1).max(150)})
const filing=source.extend({ticker,date,form:z.enum(["8-K","10-Q","10-K","6-K","20-F"])})
const prose=(max:number)=>z.string().min(1).max(max).refine(s=>!/[<>$%]/.test(s)&&!/https?:|\b\d+(?:[.,]\d+)*\s+(?:percent|basis points?|bps|dollars?|million|billion|trillion)\b/i.test(s))
const story=z.object({title:prose(160),summary:prose(700),sources:z.array(source).min(1).max(5)})
const card=z.object({ticker,why:prose(400),bullCase:prose(400),bearCase:prose(400),invalidation:prose(400),sources:z.array(source).min(1).max(5)})
const fullStory=story.extend({summary:prose(700).refine(s=>s.trim().length>=35)})
const podcast=z.object({kind:z.enum(["episode","show","search"]),url:z.string()}).strict().refine(p=>p.kind==="search"?p.url==="https://open.spotify.com/search/"+encodeURIComponent("The Tape & The Thesis"):new RegExp("^https://open[.]spotify[.]com/"+p.kind+"/[A-Za-z0-9]{22}$").test(p.url))
const brief=z.object({
  executive:fullStory,market:z.array(fullStory).min(1).max(4),outlook:z.array(fullStory).min(1).max(4),
  secAnalysis:z.array(z.object({url,whatChanged:prose(550).refine(s=>s.trim().length>=30),whyItMatters:prose(550).refine(s=>s.trim().length>=30),whatToWatch:prose(550).refine(s=>s.trim().length>=30).optional()}).strict()).max(8),
  podcast,
}).strict()
const eastern=new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"})
export const researchEditionSchema=z.object({schemaVersion:z.literal(1),editionId:z.string(),sessionDate:date,capturedAt:z.string().datetime(),
  research:z.object({mode:z.literal("public-source"),stories:z.array(story).max(8),cards:z.array(card).max(8),filings:z.array(filing).max(16),limitations:z.array(z.string().min(1).max(240)).min(1).max(8),brief:brief.optional()}).strict()
}).strict().refine(ed=>ed.editionId==="white80-"+ed.sessionDate&&eastern.format(new Date(ed.capturedAt))===ed.sessionDate&&!!(ed.research.stories.length||ed.research.cards.length||ed.research.filings.length)&&ed.research.filings.every(f=>f.date<=ed.sessionDate)&&new Set(ed.research.cards.map(c=>c.ticker)).size===ed.research.cards.length&&ed.research.cards.every(c=>c.sources.every(s=>ed.research.filings.some(f=>f.ticker===c.ticker&&f.url===s.url))))
  .refine(({research:r})=>!r.brief||(r.stories.length>0&&r.stories.length<=6&&r.stories.every(s=>fullStory.safeParse(s).success)&&r.cards.length>0&&r.cards.every(c=>c.why.trim().length>=25&&[c.bullCase,c.bearCase,c.invalidation].every(s=>s.trim().length>=20))&&new Set(r.brief.secAnalysis.map(a=>a.url)).size===r.brief.secAnalysis.length&&r.brief.secAnalysis.every(a=>r.filings.some(f=>f.url===a.url))))
export const fullResearchEditionSchema=researchEditionSchema.refine(ed=>!!ed.research.brief&&ed.research.brief.secAnalysis.every(a=>!!a.whatToWatch))
export type ResearchEdition=z.infer<typeof researchEditionSchema>
export const storedEditionSchema=z.union([researchEditionSchema,morningEditionSchema])
