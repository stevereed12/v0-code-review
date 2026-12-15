import Link from "next/link"
import { ConfirmMark, LegalDraftNotice, LegalLinks, LegalSection } from "@/components/newsletter/legal-document"
import { PublicShell } from "@/components/newsletter/public-shell"

export default function DisclaimerPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl space-y-10 px-4 py-16">
        <header className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">White 80 / Legal</p>
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Disclaimer</h1>
          <p className="text-sm text-muted-foreground">
            Effective date: <ConfirmMark>effective date</ConfirmMark>
          </p>
          <LegalDraftNotice />
        </header>

        <LegalSection id="not-advice" title="Not investment advice">
          <p>
            White 80 is a financial newsletter and research publication. It is educational and informational. It is not
            investment, financial, legal, tax, or accounting advice, and it is not a recommendation to buy, sell, or
            hold any security or other instrument.
          </p>
          <p>
            Nothing on white80.io, in the daily brief, on the member site, or in any related email is an offer or a
            solicitation to buy or sell a security. White 80 does not act as your broker, adviser, or fiduciary.
          </p>
        </LegalSection>

        <LegalSection id="general-publication" title="A general publication, not personalized advice">
          <p>
            The brief is written for subscribers as a group and sent on a regular schedule. White 80 does not interview
            you about your finances, and it does not tailor the edition to your objectives, financial situation, or
            needs. The same publication goes to the list. That is the character of a general newsletter, not a personal
            advisory letter.
          </p>
          <p>
            White 80 does not ask for your portfolio, income, debts, tax situation, or risk tolerance in order to write
            the brief, and it does not know them. You should not treat a sentence in the brief as if it were written
            for your account.
          </p>
          <p>
            The Asymmetry lab is a hypothetical calculator. You supply assumptions, and it shows the arithmetic. It does
            not tell you what to buy or sell, and a ratio it displays is not a probability or a promise of the most you
            can lose. Rocket Board is qualitative research about issuers, not a ranking of what you should own.
          </p>
          <p>
            Before this page is treated as final, a lawyer should decide whether the publication, including the scenario
            lab, is the right fit for a publisher&apos;s-exclusion disclaimer.{" "}
            <ConfirmMark>publisher&apos;s-exclusion review, including the scenario lab</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="your-decisions" title="You make your own decisions">
          <p>
            You are solely responsible for your trading and investing decisions, for whether a security is suitable for
            you, and for the outcomes. Questions about your own situation belong with a broker, adviser, or tax
            professional who is licensed to advise you. White 80 is not that person.
          </p>
          <p>
            State the registration status in this sentence:{" "}
            <ConfirmMark>registration status of the operator, the author, and any affiliate</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="data-quality" title="Data may be delayed, incomplete, or wrong">
          <p>
            Prices, timestamps, filings, headlines, and other facts in the brief can be delayed, incomplete,
            mis-transcribed, or wrong. A source link is not a warranty that the source, or White 80&apos;s reading of
            it, is accurate or current. White 80 does not provide live, streaming quotes. Premarket figures are point-in-time
            research, not a dealing price.
          </p>
          <p>
            Markets move. A note prepared before the open can be stale by the time you read it. You should check primary
            sources, including company releases and SEC filings, before you rely on a fact.
          </p>
        </LegalSection>

        <LegalSection id="past-performance" title="Past performance and hypothetical results">
          <p>
            Past performance does not predict or guarantee future results. An example, a back-of-the-envelope scenario,
            or a move that already happened is not a forecast of what a security will do next.
          </p>
          <p>
            Hypothetical and modeled results have inherent limits. They can ignore commissions, taxes, liquidity, gaps,
            and the chance that the real outcome falls outside the cases that were written down. They are illustrations,
            not a track record you should expect to repeat.
          </p>
        </LegalSection>

        <LegalSection id="risk" title="You can lose money">
          <p>
            Trading and investing involve risk, including the loss of principal. You can lose the money you commit. If
            you trade options or use leverage, you can lose more than the amount discussed in an example. White 80 is
            not responsible for your gains or losses.
          </p>
        </LegalSection>

        <LegalSection id="positions" title="The author may hold positions">
          <p>
            Steven Reed writes White 80. He may buy, sell, or hold securities discussed in the publication, including
            before a brief is published, and a position may agree or conflict with the discussion. White 80 does not
            undertake to disclose a holding before publication, and a mentioned security is not a recommendation either
            way.
          </p>
          <p>
            <ConfirmMark>whether author positions should also cover household members, entities, or other contributors</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="no-relationship" title="No advisory relationship">
          <p>
            Subscribing, reading, or emailing White 80 does not create an advisory, fiduciary, brokerage, or client
            relationship. A reply to a support or contact message is not personalized investment advice.
          </p>
          <p>
            The short notice in the site footer is a summary. This page is the disclaimer. The{" "}
            <Link href="/terms" className="underline underline-offset-4">
              Terms of Service
            </Link>{" "}
            govern use of the membership.
          </p>
        </LegalSection>

        <LegalLinks current="/disclaimer" />
      </main>
    </PublicShell>
  )
}
