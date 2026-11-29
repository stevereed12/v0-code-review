"use client"

import { useState } from "react"
import { calculateAsymmetry } from "@/lib/asymmetry"

const initial = { reference: "100", bull: "140", base: "110", bear: "90", horizonDays: "90", bullP: "30", baseP: "50", bearP: "20" }
const fields = [
  ["reference", "Reference price ($)"], ["bull", "Bull target ($)"], ["base", "Base target ($)"], ["bear", "Bear target ($)"], ["horizonDays", "Horizon (days)"],
] as const
const probabilities = [["bullP", "Bull (%)"], ["baseP", "Base (%)"], ["bearP", "Bear (%)"]] as const
const pct = (n: number) => (n > 0 ? "+" : "") + n.toFixed(1) + "%"

export default function ScenarioCalculator() {
  const [values, setValues] = useState(initial)
  const [weighted, setWeighted] = useState(false)
  const number = (key: keyof typeof initial) => values[key].trim() === "" ? NaN : Number(values[key])
  const result = calculateAsymmetry({ reference: number("reference"), bull: number("bull"), base: number("base"), bear: number("bear"), horizonDays: number("horizonDays") },
    weighted ? { bull: number("bullP"), base: number("baseP"), bear: number("bearP") } : undefined)
  const field = ([key, label]: readonly [keyof typeof initial, string]) => <label key={key} className="space-y-1 text-sm">
    <span className="block text-foreground/75">{label}</span>
    <input type="number" step="any" value={values[key]} onChange={e => setValues(v => ({ ...v, [key]: e.target.value }))} className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono" />
  </label>
  return <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><p className="font-mono text-xs uppercase tracking-widest text-primary">Scenario lab · Hypothetical</p><h2 className="mt-1 text-2xl font-semibold">Model your own assumptions</h2></div>
      <button type="button" onClick={() => { setValues(initial); setWeighted(false) }} className="rounded-md border border-border px-3 py-2 text-sm">Reset example</button>
    </div>
    <p className="text-sm text-foreground/75">Edit the price targets for the same horizon. These are your assumptions, not White80 forecasts. Nothing is saved or sent to a model.</p>
    <div className="grid gap-3 sm:grid-cols-3">{fields.map(field)}</div>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={weighted} onChange={e => setWeighted(e.target.checked)} /> Include my estimated scenario probabilities</label>
    {weighted && <div className="grid grid-cols-3 gap-3">{probabilities.map(field)}</div>}
    {!result ? <p role="status" className="text-sm text-destructive">Enter finite prices: bull above reference, bear below reference and nonnegative, base between bear and bull, and a whole-day horizon of 1–730 days.</p> :
      <div aria-live="polite" className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {(["bear","base","bull"] as const).map(k => <div key={k} className="rounded-md border border-border p-3">
            <p className="text-xs capitalize text-foreground/70">{k} return</p><p className={`mt-1 font-mono text-lg ${result.returns[k] < 0 ? "text-destructive" : "text-primary"}`}>{pct(result.returns[k])}</p>
          </div>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-primary/30 p-4"><p className="text-sm text-foreground/70">Bull / bear reward-to-risk</p><p className="mt-1 font-mono text-3xl text-primary">{result.ratio.toFixed(2)}:1</p></div>
          <div className="rounded-lg border border-border p-4"><p className="text-sm text-foreground/70">Probability-weighted return</p><p className="mt-1 font-mono text-3xl">{result.expected === null ? "—" : pct(result.expected)}</p><p className="mt-1 text-xs text-foreground/70">{!weighted ? "Optional; no assumed probabilities." : result.expected === null ? "Probabilities must total 100% and each be 0–100%." : "Based solely on your estimates."}</p></div>
        </div>
      </div>}
    <p className="text-xs leading-relaxed text-foreground/65">Price-only, unleveraged long equity model. Excludes fees, dividends and taxes. The bear case is a scenario, not a maximum possible loss. Actual outcomes can fall outside these targets.</p>
  </section>
}
