export const SITE_ORIGIN="https://www.white80.io"
export const SAMPLE_BRIEF_PATH="/sample-brief"
export const X_HANDLE="whiteeightyy"
export const X_PROFILE="https://x.com/"+X_HANDLE
export function xCompose(text:string){const url=new URL("https://x.com/intent/post");url.searchParams.set("text",text);return url.href}
export const sources=["x","linkedin","youtube","instagram","facebook","tiktok","spotify","apple-podcasts","podcast","white80-email","creator","reddit","search","referral"] as const
export const campaigns=["first-100","the-tape-and-the-thesis","research-guide"] as const
const mediums=["organic-social","podcast","email","partner","organic-search","referral"]
const placements=["header","hero","pricing","research","podcast","signup","sample-brief"]
export type Campaign={utm_source:string;utm_medium?:string;utm_campaign?:string}
export function readCampaign(get:(key:string)=>unknown):Campaign|null{
 const source=get("utm_source"),medium=get("utm_medium"),campaign=get("utm_campaign")
 if(typeof source!=="string"||!sources.some(x=>x===source))return null
 return {utm_source:source,...(typeof medium==="string"&&mediums.includes(medium)?{utm_medium:medium}:{}),...(typeof campaign==="string"&&campaigns.some(x=>x===campaign)?{utm_campaign:campaign}:{})}
}
export function readPlacement(v:unknown){return typeof v==="string"&&placements.includes(v)?v:"signup"}
export function readCampaignVisitId(value: unknown): string | null {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value) ? value : null
}
export function organicSearchCampaign(referrer: string): Campaign | null {
  try {
    const url = new URL(referrer)
    if (!["https:", "http:"].includes(url.protocol)) return null
    const hostname = url.hostname.toLowerCase()
    if (/^(www\.)?(google\.(com|ca|co\.uk|com\.au)|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(hostname)) {
      return { utm_source: "search", utm_medium: "organic-search" }
    }
  } catch {}
  return null
}
// Save only the known platform. A referrer alone cannot distinguish paid and organic.
export function arrivalCampaign(params: URLSearchParams, referrer: string): Campaign | null {
  const explicit = readCampaign(key => params.get(key))
  if (explicit) return explicit
  const search = organicSearchCampaign(referrer)
  if (search) return search
  try {
    const url = new URL(referrer)
    if (!["https:", "http:"].includes(url.protocol)) return null
    for (const network of ["instagram", "facebook", "tiktok", "youtube"]) {
      const domain = network + ".com"
      if (url.hostname === domain || url.hostname.endsWith("." + domain)) {
        return { utm_source: network, utm_medium: "referral" }
      }
    }
  } catch {}
  return null
}

export function isPublicGrowthPage(pathname: string) {
  return pathname === "/" || pathname === "/research" || pathname.startsWith("/research/") ||
    pathname === "/the-tape-and-the-thesis" || pathname === "/pricing" || pathname === SAMPLE_BRIEF_PATH
}
export const articles=[
 {slug:"how-to-read-a-premarket-brief",title:"How to read a premarket brief",description:"Separate catalysts from price action and identify what would change your view.",sections:[["Start with context","Identify the economic calendar and the latest company announcements. A market move does not by itself establish its cause."],["Find the primary source","Check the date and wording of the original filing or release. Separate reported facts from interpretation."],["Write both sides","Identify the strongest argument for and against a thesis. State the observation that would invalidate it."],["Reassess","When new evidence arrives, update your thesis instead of defending the original view."]]},
 {slug:"bull-bear-base-case",title:"How to build a bull, base and bear case",description:"A repeatable framework for thinking about uncertain outcomes.",sections:[["Start with assumptions","Use the same horizon for all three cases. List assumptions about demand, margins, competition and execution."],["Make the cases distinct","The bull case describes favorable conditions; the bear case describes adverse ones; the base case is a plausible middle path, not a guarantee."],["Define invalidation","Identify evidence that would cause you to revise the thesis. Keep the distinction between a scenario and a prediction."],["Compare risk and reward","A large potential reward does not make an outcome likely. Consider downside beyond your modeled bear case."]]},
 {slug:"what-is-investment-asymmetry",title:"What is investment asymmetry?",description:"Understand reward-to-risk ratios, scenario assumptions and their limitations.",sections:[["The concept","Asymmetry compares potential upside with potential downside. A hypothetical 40% upside and 10% downside implies a 4:1 reward-to-risk ratio."],["The limitation","The ratio says nothing about probability or the maximum possible loss. Outcomes may fall outside the modeled range."],["Make assumptions explicit","Use a consistent reference price and time horizon, and record the rationale for each scenario."],["Stress-test the thesis","Change assumptions and see how the ratio responds. Do not mistake a model for certainty."]]},
 {slug:"how-to-read-sec-filings",title:"How to read SEC filings for investment research",description:"Know the difference between annual reports, quarterly reports and material-event filings.",sections:[["Annual and quarterly reports","Form 10-K provides annual disclosures; Form 10-Q provides quarterly disclosures. Read risk factors, management discussion and financial statements."],["Material events","Form 8-K can disclose material events, including earnings announcements. Check the filing and its exhibits for context."],["Follow the evidence","Use SEC EDGAR to find the original filing and compare changes with prior periods. Do not rely on a headline alone."],["Separate fact and interpretation","A disclosure can support several competing explanations. Identify the uncertainties that remain."]]}
] as const
export function campaignLink(path:string,source:typeof sources[number],campaign:typeof campaigns[number]="first-100"){
 if(!["/","/research","/the-tape-and-the-thesis",SAMPLE_BRIEF_PATH,...articles.map(a=>"/research/"+a.slug)].includes(path))throw Error("Unknown public destination")
 const url=new URL(path,SITE_ORIGIN);url.searchParams.set("utm_source",source);url.searchParams.set("utm_medium",["podcast","spotify","apple-podcasts"].includes(source)?"podcast":source==="creator"?"partner":source==="white80-email"?"email":source==="search"?"organic-search":source==="referral"?"referral":"organic-social");url.searchParams.set("utm_campaign",campaign);return url.href
}
export const sampleDistribution = {
  x: "How much of a power auction win ends up in earnings? Inside the Dec. 23 White 80 Brief, we compare Vistra and Constellation and break down four Top Plays, including the risks that could change our view. Read the sample: " + campaignLink(SAMPLE_BRIEF_PATH, "x"),
  podcast: campaignLink(SAMPLE_BRIEF_PATH, "podcast"),
  referral: campaignLink(SAMPLE_BRIEF_PATH, "referral"),
}
export function trialCampaignLink(source: typeof sources[number], campaign: typeof campaigns[number] = "first-100") {
  return campaignLink("/", source, campaign) + "#signup"
}
export function dailyDrafts(date:string){
 const n=Date.parse(date+"T12:00:00Z");if(!Number.isFinite(n))throw Error("Invalid date")
 const a=articles[((Math.floor(n/86400000)%articles.length)+articles.length)%articles.length]
 const path="/research/"+a.slug
 return [{time:"5:45 AM PT",channel:"X",body:a.description+" "+campaignLink(path,"x","research-guide")},{time:"8:00 AM PT",channel:"LinkedIn",body:a.sections[0][1]+" "+a.sections[2][1]+" Read the White80 research guide: "+campaignLink(path,"linkedin","research-guide")},{time:"1:30 PM PT",channel:"X",body:a.sections[3][1]+" "+campaignLink(path,"x","research-guide")},{time:"4:00 PM PT",channel:"Podcast / social",body:"The Tape & The Thesis: explore the research process behind White80. "+campaignLink("/the-tape-and-the-thesis","podcast","the-tape-and-the-thesis")}]
}

export const launchBio="Daily market intelligence. Source-linked research, bull & bear cases, and disciplined risk analysis. White80 Pro."
export const launchPinnedPost="White80 Pro is a daily market research desk: source-linked intelligence, competing bull and bear cases, and tools to think clearly about risk. No personal API keys required. Explore White80: "+campaignLink("/","x","first-100")
const xEditorial=[
 {slug:"how-to-read-a-premarket-brief",am:"A headline is not a thesis. Start with the original release, identify what changed, and write down the uncertainty that remains.",pm:"Before the next market session, ask: what evidence would actually change my view? A thesis without an invalidation condition is difficult to test."},
 {slug:"bull-bear-base-case",am:"The most useful bear case is one a serious skeptic would make, not a straw man. Write it before you get comfortable with the bull case.",pm:"Use the same time horizon in your bull, base and bear cases. Otherwise the outcomes are not directly comparable."},
 {slug:"what-is-investment-asymmetry",am:"A hypothetical 40% upside and 10% downside gives a 4:1 reward-to-risk ratio. That ratio alone does not tell you the odds.",pm:"An attractive upside-to-downside ratio is not proof of a good opportunity. Stress-test the assumptions behind both numbers."},
 {slug:"how-to-read-sec-filings",am:"An 8-K can disclose a material event. Read the actual filing and exhibits before drawing conclusions from the headline.",pm:"The risk factors in a filing are worth comparing against prior periods. What changed, and is that change material to your thesis?"},
 {slug:"how-to-read-a-premarket-brief",am:"Price movement and its cause are different things. When the cause is unclear, label it unknown rather than inventing an explanation.",pm:"A useful research note distinguishes what happened, what it might mean, and what is still unknown. Keep those three things separate."},
 {slug:"bull-bear-base-case",am:"If the only thing your bull and bear cases disagree on is the target price, revisit the actual business assumptions.",pm:"Demand, competition, margins and execution can all change a thesis. Name which assumption matters most before looking for more evidence."},
 {slug:"what-is-investment-asymmetry",am:"A scenario is an assumption-driven outcome, not a prediction. The real downside can exceed your modeled bear case.",pm:"Change one assumption at a time when stress-testing a scenario. See which input has the biggest effect on your modeled risk and reward."},
 {slug:"how-to-read-sec-filings",am:"10-K for annual disclosures. 10-Q for quarterly disclosures. 8-K for certain material events. Start with the source, not the commentary.",pm:"A filing can support several competing interpretations. Distinguish what management reported from the conclusions you draw."},
 {slug:"how-to-read-a-premarket-brief",am:"A good premarket brief makes the upcoming economic releases and company disclosures easy to find. It does not pretend to know their outcomes.",pm:"When new evidence contradicts the morning thesis, updating the thesis is part of the process, not a failure of the process."},
 {slug:"bull-bear-base-case",am:"The base case is a plausible middle path. It is not a guarantee, and the three scenarios do not define every possible outcome.",pm:"Write down the evidence that would weaken your preferred case. Revisit it rather than collecting only facts that agree with you."},
 {slug:"what-is-investment-asymmetry",am:"Reward-to-risk calculations need a consistent reference price. Comparing examples built on different reference prices can be misleading.",pm:"A favorable scenario ratio says nothing about probability on its own. Keep the size of potential outcomes distinct from their likelihood."},
 {slug:"how-to-read-sec-filings",am:"When comparing two quarterly filings, read the financial statements and management discussion together. Each provides context for the other.",pm:"Source dates matter. An old disclosure may still be useful context, but should not be presented as a new catalyst."},
 {slug:"how-to-read-a-premarket-brief",am:"Start with the economic calendar and company announcements. Build a view around evidence, not the volume of commentary about it.",pm:"A research framework should be repeatable when conditions change. Record the observations, interpretations and unresolved questions separately."},
 {slug:"bull-bear-base-case",am:"Competing scenarios are a way to organize uncertainty, not to eliminate it. Make the disagreement between cases explicit.",pm:"A useful invalidation condition is observable. Define what would need to change in the business or the evidence for you to reconsider."}
] as const
export function editorialQueue(start:string,days=14){
 const date=new Date(start+"T12:00:00Z")
 if(!Number.isInteger(days)||days<1||days>14||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==start)throw Error("Invalid editorial window")
 const epoch=Date.parse("2026-11-30T12:00:00Z")
 return Array.from({length:days},(_,i)=>{
  const at=new Date(+date+86400000*i),offset=Math.floor((+at-epoch)/86400000),item=xEditorial[((offset%14)+14)%14]
  const link=campaignLink("/research/"+item.slug,"x","research-guide")
  return {date:at.toISOString().slice(0,10),posts:[{time:"5:45 AM PT",body:item.am+" "+link},{time:"1:30 PM PT",body:item.pm+" "+link}]}
 })
}
