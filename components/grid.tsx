import type { Grid } from "../lib/grid"

export function GridSection({grid}:{grid:Grid}) {
  return <section id="grid-compute" className="space-y-4">
    <h2 className="text-2xl font-semibold">Grid &amp; Compute</h2>
    <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Power · Infrastructure · Nuclear fuel</p>
    <p>{grid.lead}</p>
    {grid.weekly&&<aside className="rounded-xl border bg-muted/40 p-4">
      <h3 className="font-semibold">Weekly recap</h3><p>{grid.weekly}</p>
    </aside>}
    {grid.events.map(e=><article key={e.url} className="space-y-2 rounded-xl border p-4">
      <p className="font-mono text-sm font-bold">{e.symbols.join(" · ")}</p>
      <h3 className="text-lg font-semibold">{e.title}</h3><p>{e.watch}</p>
      <a className="text-sm underline" href={e.url}>{e.source} · {e.date}</a>
    </article>)}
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
