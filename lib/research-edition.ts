import {z} from "zod"
import {morningEditionSchema} from "./morning-edition"
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+"T12:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s})
const ticker=z.string().regex(/^[A-Z][A-Z0-9.-]{0,9}$/)
const url=z.string().url().max(2048).refine(s=>{try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&["sec.gov","bls.gov","bea.gov","federalreserve.gov","treasury.gov","census.gov","eia.gov"].some(d=>u.hostname===d||u.hostname.endsWith("."+d))}catch{return false}})
const source=z.object({url,title:z.string().min(1).max(300),source:z.string().min(1).max(150)})
const filing=source.extend({ticker,date,form:z.enum(["8-K","10-Q","10-K","6-K","20-F"])})
const prose=(max:number)=>z.string().min(1).max(max).refine(s=>!/[<>$%\d]/.test(s)&&!/https?:/i.test(s))
const story=z.object({title:prose(160),summary:prose(700),sources:z.array(source).min(1).max(5)})
const card=z.object({ticker,why:prose(400),bullCase:prose(400),bearCase:prose(400),invalidation:prose(400),sources:z.array(source).min(1).max(5)})
const eastern=new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"})
export const researchEditionSchema=z.object({schemaVersion:z.literal(1),editionId:z.string(),sessionDate:date,capturedAt:z.string().datetime(),
  research:z.object({mode:z.literal("public-source"),stories:z.array(story).max(8),cards:z.array(card).max(8),filings:z.array(filing).max(16),limitations:z.array(z.string().min(1).max(240)).min(1).max(8)}).strict()
}).strict().refine(ed=>ed.editionId==="white80-"+ed.sessionDate&&eastern.format(new Date(ed.capturedAt))===ed.sessionDate&&!!(ed.research.stories.length||ed.research.cards.length||ed.research.filings.length)&&ed.research.filings.every(f=>f.date<=ed.sessionDate)&&new Set(ed.research.cards.map(c=>c.ticker)).size===ed.research.cards.length&&ed.research.cards.every(c=>c.sources.every(s=>ed.research.filings.some(f=>f.ticker===c.ticker&&f.url===s.url))))
export type ResearchEdition=z.infer<typeof researchEditionSchema>
export const storedEditionSchema=z.union([researchEditionSchema,morningEditionSchema])
