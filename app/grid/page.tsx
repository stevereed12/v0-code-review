import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { WaitlistForm } from "@/components/grid/waitlist-form"
import { isGridPageEnabled } from "@/lib/grid-flag"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export const metadata: Metadata = {
  title: { absolute: "Grid & Compute Brief waitlist | White 80" },
  description: "Waitlist for a weekly, source-linked brief on the AI power trade.",
}

export default function GridPage() {
  if (!isGridPageEnabled(process.env)) notFound()
  return (
    <div className="grid-page">
      <div className="draft">
        DRAFT. Hidden test. Not linked from the site. Not ready for the public until every highlighted [CONFIRM] is filled in.
      </div>
      <header>
        <div className="wrap">
          <div className="mark">
            WHITE <span>80</span>
          </div>
        </div>
      </header>
      <main className="wrap">
        <h1>The AI power trade, with the sources attached.</h1>
        <p className="lead">
          A weekly brief on the filings, grid decisions and power deals behind GEV, VRT, VST, CEG, TLN and the uranium and SMR names. Every figure is linked to its source and stamped in Pacific Time.
        </p>

        <h2>What you get</h2>
        <ul className="v">
          <li>
            <b>One weekly deep issue</b> on power sellers, equipment makers, uranium, SMRs and fuel cells.
          </li>
          <li>
            <b>Short pre-market notes</b> when something material hits: SEC filings, FERC and NRC actions, PJM and other ISO results, hyperscaler power contracts.
          </li>
          <li>
            <b>Source-first.</b> Links to the 8-K, the docket or the wire, plus a timestamp on every number. If we can&apos;t source a figure, we leave it out.
          </li>
        </ul>

        <h2>Sample excerpt</h2>
        <div className="card">
          <b>Sample Issue 1, Thursday Dec 10, 2026</b>
          <ul className="v" style={{ marginTop: 8 }}>
            <li>The Fed hiked to 4%-4.25% on Dec 9 and Nscale paused a data-center build for financing; the AI-power group fell with it.</li>
            <li>PJM&apos;s 2029/2030 capacity auction is open through Dec 15; results are due Dec 22.</li>
            <li>Constellation&apos;s Dec 9 8-K: Daniel Eggers becomes President and COO on Jan 1, 2027.</li>
          </ul>
          <table aria-label="Sample prices">
            <thead>
              <tr>
                <th>Ticker</th>
                <th>Dec 9 close</th>
                <th>12:05 PM PT Dec 10</th>
                <th>Day</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>GEV</td>
                <td>$741.49</td>
                <td>$696.16</td>
                <td>-6.1%</td>
              </tr>
              <tr>
                <td>VST</td>
                <td>$137.04</td>
                <td>$132.22</td>
                <td>-3.5%</td>
              </tr>
              <tr>
                <td>CEG</td>
                <td>$242.32</td>
                <td>$233.88</td>
                <td>-3.5%</td>
              </tr>
            </tbody>
          </table>
          <p className="small">
            Source: Yahoo Finance, cross-checked with Nasdaq, pulled Dec 10, 2026 12:05-12:07 PM PT.{" "}
            <a href="/grid/sample">Read the full sample issue free, no signup</a>.
          </p>
        </div>

        <h2>Founding price</h2>
        <p>
          Founding members pay <b>$19/month</b> and keep that price for as long as their subscription stays active. Reserving costs nothing: no card, no payment, no obligation. We&apos;ll email you before anything is charged.{" "}
          <span className="confirm">[CONFIRM with Steven: "keep that price while subscribed" wording, and the number of founding spots, if any]</span>
        </p>

        <WaitlistForm />

        <h2>How it&apos;s made</h2>
        <p>
          Research is assembled by AI bots from public sources (SEC EDGAR, regulator and ISO filings, company releases, free market-data endpoints) and then checked against those sources.{" "}
          <span className="confirm">[CONFIRM: describe Steven's human review accurately before launch]</span>
        </p>
      </main>
      <footer>
        <div className="wrap">
          <p>
            <b>Disclosures.</b> The publisher, Steven Reed, holds positions in companies covered, including GEV, VRT, VST, CEG, TLN, CCJ and OKLO{" "}
            <span className="confirm">[CONFIRM exact list]</span>. This is a general-circulation publication, impersonal and not tailored to any reader. It is not investment advice or an offer to buy or sell any security. Market data comes from free, delayed or snapshot sources and may contain errors. Past moves do not predict future results. Founding-price reservations are non-binding expressions of interest; no payment is collected on this page.
          </p>
          <p>
            White 80 · White Eighty Ventures LLC · <span className="confirm">[CONFIRM: mailing address]</span> ·{" "}
            <span className="confirm">[CONFIRM: privacy and terms links]</span>
          </p>
        </div>
      </footer>
    </div>
  )
}
