export const SITE_ORIGIN="https://www.white80.io"
export const SPOTIFY_SHOW="https://open.spotify.com/show/4FeJKBVNZyDNOqZazV0AiD"
export const X_HANDLE="whiteeightyy"
export const X_PROFILE="https://x.com/"+X_HANDLE
export function xCompose(text:string){const url=new URL("https://x.com/intent/post");url.searchParams.set("text",text);return url.href}
export const sources=["x","linkedin","youtube","spotify","apple-podcasts","podcast","white80-email","creator","reddit"] as const
export const campaigns=["first-100","the-tape-and-the-thesis","research-guide"] as const
const mediums=["organic-social","podcast","email","partner"]
const placements=["header","hero","pricing","research","podcast","signup"]
export type Campaign={utm_source:string;utm_medium?:string;utm_campaign?:string}
export function readCampaign(get:(key:string)=>unknown):Campaign|null{
 const source=get("utm_source"),medium=get("utm_medium"),campaign=get("utm_campaign")
 if(typeof source!=="string"||!sources.some(x=>x===source))return null
 return {utm_source:source,...(typeof medium==="string"&&mediums.includes(medium)?{utm_medium:medium}:{}),...(typeof campaign==="string"&&campaigns.some(x=>x===campaign)?{utm_campaign:campaign}:{})}
}
export function readPlacement(v:unknown){return typeof v==="string"&&placements.includes(v)?v:"signup"}
export const articles=[
 {slug:"how-to-read-a-premarket-brief",title:"How to read a premarket brief",description:"Separate catalysts from price action and identify what would change your view.",sections:[["Start with context","Identify the economic calendar and the latest company announcements. A market move does not by itself establish its cause."],["Find the primary source","Check the date and wording of the original filing or release. Separate reported facts from interpretation."],["Write both sides","Identify the strongest argument for and against a thesis. State the observation that would invalidate it."],["Reassess","When new evidence arrives, update your thesis instead of defending the original view."]]},
 {slug:"bull-bear-base-case",title:"How to build a bull, base and bear case",description:"A repeatable framework for thinking about uncertain outcomes.",sections:[["Start with assumptions","Use the same horizon for all three cases. List assumptions about demand, margins, competition and execution."],["Make the cases distinct","The bull case describes favorable conditions; the bear case describes adverse ones; the base case is a plausible middle path, not a guarantee."],["Define invalidation","Identify evidence that would cause you to revise the thesis. Keep the distinction between a scenario and a prediction."],["Compare risk and reward","A large potential reward does not make an outcome likely. Consider downside beyond your modeled bear case."]]},
 {slug:"what-is-investment-asymmetry",title:"What is investment asymmetry?",description:"Understand reward-to-risk ratios, scenario assumptions and their limitations.",sections:[["The concept","Asymmetry compares potential upside with potential downside. A hypothetical 40% upside and 10% downside implies a 4:1 reward-to-risk ratio."],["The limitation","The ratio says nothing about probability or the maximum possible loss. Outcomes may fall outside the modeled range."],["Make assumptions explicit","Use a consistent reference price and time horizon, and record the rationale for each scenario."],["Stress-test the thesis","Change assumptions and see how the ratio responds. Do not mistake a model for certainty."]]},
 {slug:"how-to-read-sec-filings",title:"How to read SEC filings for investment research",description:"Know the difference between annual reports, quarterly reports and material-event filings.",sections:[["Annual and quarterly reports","Form 10-K provides annual disclosures; Form 10-Q provides quarterly disclosures. Read risk factors, management discussion and financial statements."],["Material events","Form 8-K can disclose material events, including earnings announcements. Check the filing and its exhibits for context."],["Follow the evidence","Use SEC EDGAR to find the original filing and compare changes with prior periods. Do not rely on a headline alone."],["Separate fact and interpretation","A disclosure can support several competing explanations. Identify the uncertainties that remain."]]}
] as const
export function campaignLink(path:string,source:typeof sources[number],campaign:typeof campaigns[number]="first-100"){
 if(!["/","/research","/the-tape-and-the-thesis",...articles.map(a=>"/research/"+a.slug)].includes(path))throw Error("Unknown public destination")
 const url=new URL(path,SITE_ORIGIN);url.searchParams.set("utm_source",source);url.searchParams.set("utm_medium",["podcast","spotify","apple-podcasts"].includes(source)?"podcast":source==="creator"?"partner":source==="white80-email"?"email":"organic-social");url.searchParams.set("utm_campaign",campaign);return url.href
}
export function dailyDrafts(date:string){
 const n=Date.parse(date+"T12:00:00Z");if(!Number.isFinite(n))throw Error("Invalid date")
 const a=articles[((Math.floor(n/86400000)%articles.length)+articles.length)%articles.length]
 const path="/research/"+a.slug
 return [{time:"5:45 AM PT",channel:"X",body:a.description+" "+campaignLink(path,"x","research-guide")},{time:"8:00 AM PT",channel:"LinkedIn",body:a.sections[0][1]+" "+a.sections[2][1]+" Read the White80 research guide: "+campaignLink(path,"linkedin","research-guide")},{time:"1:30 PM PT",channel:"X",body:a.sections[3][1]+" "+campaignLink(path,"x","research-guide")},{time:"4:00 PM PT",channel:"Podcast / social",body:"Listen to The Tape & The Thesis on Spotify. Explore the podcast and the research process behind White80. "+campaignLink("/the-tape-and-the-thesis","podcast","the-tape-and-the-thesis")}]
}
