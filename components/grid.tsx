import type { Grid } from "../lib/grid"

export function GridSection({grid}:{grid:Grid}) {
  return <section id="grid-compute" className="space-y-4">
    <h2 className="text-2xl font-semibold">Grid &amp; Compute</h2>
    {grid.daily?<DailyCheck grid={grid}/>:<>
    <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Power · Infrastructure · Nuclear fuel</p>
    <p>{grid.lead}</p></>}
    {grid.weekly&&<aside className="rounded-xl border bg-muted/40 p-4">
      <h3 className="font-semibold">Weekly recap</h3><p>{grid.weekly}</p>
    </aside>}
    {!grid.daily&&grid.events.map(e=><article key={e.url} className="space-y-2 rounded-xl border p-4">
      <p className="font-mono text-sm font-bold">{e.symbols.join(" · ")}</p>
      <h3 className="text-lg font-semibold">{e.title}</h3><p>{e.watch}</p>
      <a className="text-sm underline" href={e.url}>{e.source} · {e.date}</a>
    </article>)}
    {grid.daily&&<h3 className="font-semibold">Watchlist · USD</h3>}
    <ul className="divide-y rounded-xl border px-4">{grid.rows.map(r=>
      <li key={r.symbol} className="py-3">
        <div className="flex flex-wrap items-baseline gap-x-3 tabular-nums">
          <strong className="w-14">{r.symbol}</strong>
          <span className="whitespace-nowrap font-semibold">{r.price}</span>
          <strong className="whitespace-nowrap" style={{color:r.change.startsWith("-")?"var(--destructive)":undefined}}>{r.change}</strong>
          <span className="text-sm text-muted-foreground">{r.session}</span>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          {r.refs.map(x=><a key={x.label} className="underline" href={x.url}>{x.label}</a>)}
        </div>
      </li>)}</ul>
    {grid.rate&&<a className="block text-sm underline" href={grid.rate.url}>{grid.rate.label}</a>}
    <p className="text-sm text-muted-foreground">{grid.disclosure}</p>
  </section>
}

function DailyCheck({grid}:{grid:Grid}){
  const d=grid.daily!
  const event=d.focus===undefined?undefined:grid.events[d.focus]
  const time=new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit",timeZone:"America/Los_Angeles"}).format(new Date(grid.capturedAt))
  const cite=(e:Grid["events"][number])=><a className="text-sm underline" href={e.url}>{e.source} · {e.date}</a>
  const heading="Daily check-in · "+grid.capturedAt.slice(0,10)
  const sub="font-semibold text-sm tracking-wide uppercase text-muted-foreground"
  return <>
    <p className={sub}>{heading} · {time} PT</p>
    <h3 className="text-lg font-semibold">{grid.lead}</h3>
    {event&&<><p>{event.watch}</p>{cite(event)}</>}
    <p><strong>Premarket</strong> {d.pulse}</p>
    <h3 className={sub}>Top plays · Ranked by catalyst</h3>
    {d.plays.length===0&&<p>No qualifying setup. We need a direct company filing and a verified price.</p>}
    {d.plays.map((p,i)=>{
      const r=grid.rows.find(row=>row.symbol===p.symbol)!,e=grid.events[p.evidence]
      const live=r.session==="Premarket"&&!!r.change
      return <article key={p.symbol} className="space-y-2 rounded-xl border p-4">
        <p className={sub}>{i+1} · {p.label}</p>
        <h4 className="text-xl font-semibold">{p.symbol}</h4>
        <a className="text-sm underline" href={r.refs[0].url}>{r.price} · {live?r.change+" premarket":"Watch only · "+r.session.toLowerCase()} · {r.refs[0].label}</a>
        {e!==event&&<p>{e.title}</p>}
        <p>{p.why}</p><p><strong>Watch</strong> {p.confirm}</p><p><strong>Risk</strong> {p.risk}</p>
        {cite(e)}
      </article>
    })}
    {grid.events.filter((e,i)=>e!==event&&!d.plays.some(p=>p.evidence===i)).map(e=>
      <article className="space-y-2" key={e.url}><p><strong>{e.symbols.join(" · ")}</strong> {e.title}</p><p>{e.watch}</p>{cite(e)}</article>)}
  </>
}
