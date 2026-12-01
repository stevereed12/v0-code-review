import type {ResearchEdition} from "@/lib/research-edition"
import Link from "next/link"
import ScenarioCalculator from "@/components/asymmetry/scenario-calculator"
type Mode="daily"|"rocket"|"asymmetry"
export function ResearchView({edition,mode}:{edition:ResearchEdition|null;mode:Mode}){
 const data=edition?.research;const date=edition?.sessionDate
 const captured=edition?new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date(edition.capturedAt)):null
 const brief=data?.brief
 const sources=(ss:{url:string;title:string;source:string}[])=> <div className="mt-2 flex flex-wrap gap-3 text-xs">{ss.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary underline">{s.title} · {s.source}</a>)}</div>
 const stories=(title:string,items:NonNullable<NonNullable<ResearchEdition["research"]["brief"]>["market"]>)=><section className="space-y-3"><h2 className="text-2xl font-semibold">{title}</h2>{items.map((s,i)=><article key={i} className="rounded-xl border border-border bg-card p-5"><h3 className="font-semibold">{s.title}</h3><p className="mt-2">{s.summary}</p>{sources(s.sources)}</article>)}</section>
 return <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-8">
 <header className="border-b border-border pb-5"><p className="font-mono text-xs text-primary">WHITE80 PRO / PUBLIC-SOURCE RESEARCH</p><h1 className="mt-3 text-4xl font-semibold sm:text-6xl">{mode==="daily"?"The Daily":mode==="rocket"?"Rocket Board":"Asymmetry Index"}</h1><p className="mt-2 text-sm text-foreground/70">{date?"Saved edition · "+date+" · Research captured "+captured:"No public-source edition available."}</p></header>
 <nav className="flex flex-wrap gap-4 text-sm">{[["morning-edition","The Daily"],["rocket-board","Rocket Board"],["asymmetry","Asymmetry Index"]].map(([path,label])=><Link key={path} className="text-primary underline" href={`/dashboard/${path}${date?"?date="+date:""}`}>{label}</Link>)}</nav>
 {mode==="asymmetry"&&<><details open className="rounded-xl border border-border p-5"><summary className="font-semibold cursor-pointer">Understanding asymmetry · Quick guide</summary><p className="mt-3">A potential gain compared with a potential loss. An upside of 40% against downside of 10% is 4:1 reward-to-risk. Consider probabilities, horizon, and thesis invalidation. A scenario is not a maximum loss or forecast.</p></details><p className="rounded border border-border p-4 text-foreground/75">Market index and numerical equity scenarios are not scored: no licensed reference prices or calibrated inputs.</p></>}
 {mode==="rocket"&&<p className="rounded border border-border p-4 text-foreground/75">Qualitative catalyst watchlist, not a numeric ranking. No licensed price or volume data is available.</p>}
 {mode==="daily"&&brief&&<>{stories("Executive Brief",[brief.executive])}{stories("Market Intelligence",brief.market)}</>}
 {mode==="daily"&&data&&data.stories.length>0&&stories("AI & Technology Research",data.stories)}
 {mode==="daily"&&data&&data.cards.length>0&&<h2 className="text-2xl font-semibold">Rocket Watchlist</h2>}
 {data?.cards.map(c=><article key={c.ticker} className="rounded-xl border border-border bg-card p-5 space-y-3"><h2 className="font-mono text-2xl">{c.ticker}</h2><p>{c.why}</p><div className="grid gap-3 sm:grid-cols-2"><p><strong>Bull case:</strong> {c.bullCase}</p><p><strong>Bear case:</strong> {c.bearCase}</p></div><p><strong>Invalidation:</strong> {c.invalidation}</p>{sources(c.sources)}</article>)}
 {mode==="daily"&&data&&(brief?(brief.secAnalysis.length>0&&<section className="space-y-3"><h2 className="text-2xl font-semibold">SEC Analysis</h2>{brief.secAnalysis.map(a=>{const filing=data.filings.find(f=>f.url===a.url)!;return <article key={a.url} className="rounded-xl border border-border bg-card p-5"><h3 className="font-semibold">{filing.ticker} · filed {filing.date}</h3><p className="mt-2"><strong>What changed</strong> {a.whatChanged}</p><p className="mt-2"><strong>Why it matters</strong> {a.whyItMatters}</p>{a.whatToWatch&&<p className="mt-2"><strong>What to watch next</strong> {a.whatToWatch}</p>}{sources([filing])}</article>})}</section>):<section><h2 className="text-xl font-semibold">Recent SEC filings</h2>{sources(data.filings)}</section>)}
 {mode==="daily"&&brief&&<>{stories("Forward Outlook",brief.outlook)}<section><h2 className="text-2xl font-semibold">The Tape &amp; The Thesis</h2><a href={brief.podcast.url} className="text-primary underline" rel="noopener noreferrer" target="_blank">{brief.podcast.kind==="episode"?"Listen to today’s episode":brief.podcast.kind==="show"?"Listen on Spotify":"Find the show on Spotify"}</a></section></>}
 {mode==="daily"&&data&&!brief&&data.stories.length===0&&<p className="rounded border border-border p-4">This archived edition contains filing metadata only. A complete research brief was not available.</p>}
 {data&&<section className="space-y-1 text-xs text-foreground/65">{data.limitations.map(s=><p key={s}>{s}</p>)}</section>}
 {mode==="asymmetry"&&<ScenarioCalculator/>}
 </main>
}
