import Link from "next/link"
import { ConfirmMark, LegalDraftNotice, LegalLinks, LegalSection } from "@/components/newsletter/legal-document"
import { PublicShell } from "@/components/newsletter/public-shell"
import { DELIVERY, NEWSLETTER } from "@/lib/newsletter"

const price = NEWSLETTER.priceInCents / 100

export default function TermsPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl space-y-10 px-4 py-16">
        <header className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">White 80 / Legal</p>
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">
            Effective date: <ConfirmMark>effective date</ConfirmMark>
          </p>
          <LegalDraftNotice />
        </header>

        <LegalSection id="agreement" title="Agreement">
          <p>
            These terms are between you and <ConfirmMark>legal name of the operator</ConfirmMark>, the publisher of
            White 80 at white80.io (&quot;White 80&quot;, &quot;we&quot;, &quot;us&quot;). By starting a trial, creating
            an account, or using the member site, you agree to these terms and to the{" "}
            <Link href="/disclaimer" className="underline underline-offset-4">
              Disclaimer
            </Link>
            . If you do not agree, do not subscribe.
          </p>
          <p>
            The postal address for the publication is the one shown in the site footer. This draft does not print a
            street address. <ConfirmMark>mailing address for legal notices</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="service" title="The service">
          <p>
            White 80 Pro is a daily pre-market research membership. It includes The Daily (a source-linked brief on
            trading days, scheduled for {DELIVERY.premarket}, not on weekends or market holidays), qualitative issuer
            research (Rocket Board), a hypothetical scenario lab (Asymmetry), a member site, and email delivery. You do
            not supply market-data or model API keys.
          </p>
          <p>
            The brief is research and education for a general audience. It is not personalized investment advice. Read
            the Disclaimer before you rely on anything we publish. We may change, pause, or stop a feature, a delivery
            time, or the publication itself.
          </p>
        </LegalSection>

        <LegalSection id="eligibility" title="Who may subscribe">
          <p>
            You may start a trial only if you can enter a binding contract and you are at least 18 years old. You
            subscribe for yourself, not as a stand-in for another person, unless you have authority to bind that
            person and you say so when you contact us.
          </p>
          <p>
            <ConfirmMark>minimum age</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="accounts" title="Accounts">
          <p>
            Checkout uses the email you submit. After Stripe confirms the session, you can set a password and open the
            member account. Supabase Auth holds the sign-in. You are responsible for the password and for activity under
            the account. Tell us at contact@white80.io if you believe someone else is using it.
          </p>
          <p>
            The membership is for one person. Do not share the login or let someone else use the paid brief as if they
            had subscribed.
          </p>
        </LegalSection>

        <LegalSection id="billing" title="Trial, price, and billing">
          <p>
            White 80 Pro is ${price} per month in U.S. dollars, billed by Stripe, after a {NEWSLETTER.trialDays}-day
            free trial. Starting checkout asks for an email. Stripe then collects a card. Nothing is charged for the
            trial days if the membership ends before the trial converts. Unless you cancel first, the subscription
            continues at ${price} per month on that card when the trial ends.
          </p>
          <p>
            You can cancel from{" "}
            <Link href="/account" className="underline underline-offset-4">
              My account
            </Link>
            . Cancellation is scheduled for the end of the current period: the trial end, if you are still in the trial,
            or the end of the paid period if you cancel later. You keep access until then, and you are not billed for a
            following period. Before that date you can resume. The account page can also open Stripe&apos;s billing
            portal to update the card and other billing Stripe makes available there.
          </p>
          <p>
            If a payment fails, Stripe may retry it, and the membership can be marked past due. Access can end if the
            payment is not brought current. Canceling stops the next charge. It does not, by itself, refund a charge
            Stripe has already made.
          </p>
          <p>
            <ConfirmMark>refund policy</ConfirmMark> <ConfirmMark>whether sales tax or VAT is added</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="email" title="Email and unsubscribe">
          <p>
            The welcome note after checkout is a message about the trial. The daily brief is the recurring publication.
            Use the unsubscribe link in a brief to stop email to that address. Unsubscribing does not cancel the
            membership and does not change billing. Cancel billing from the account page, as described above.
          </p>
          <p>
            You agree that we may send service messages about the membership to the email on the account, including the
            welcome note. Those messages are separate from the brief you can unsubscribe from.
          </p>
        </LegalSection>

        <LegalSection id="acceptable-use" title="Acceptable use">
          <p>You agree not to:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Use the service to break the law, or to mislead someone about who you are.</li>
            <li>Share your account, copy the paid brief for redistribution, or resell it.</li>
            <li>Scrape, probe, overload, or disrupt the site or the email.</li>
            <li>Try to access another person&apos;s account or the systems that send the brief.</li>
            <li>Remove the disclaimer or present White 80&apos;s research as your own advice to someone else.</li>
          </ul>
        </LegalSection>

        <LegalSection id="ip" title="Intellectual property">
          <p>
            The brief, the site, the research, and the White 80 name and marks belong to the operator or its licensors.
            While your membership is active, we give you a personal, non-exclusive, non-transferable, revocable license
            to read the brief and use the member site for your own information. You do not acquire ownership of the
            content. The license ends when the membership ends.
          </p>
        </LegalSection>

        <LegalSection id="disclaimer" title="No warranty">
          <p>
            The service and the content are provided as available. To the maximum extent permitted by law, White 80
            disclaims warranties of accuracy, completeness, timeliness, merchantability, fitness for a particular
            purpose, and non-infringement. Data may be delayed or wrong, as the Disclaimer explains. We do not warrant
            that the site or the email will be uninterrupted.
          </p>
        </LegalSection>

        <LegalSection id="liability" title="Limitation of liability">
          <p>
            To the maximum extent permitted by law, White 80 is not liable for trading losses, lost profits, lost data,
            or indirect, incidental, special, consequential, or punitive damages, whether or not we knew they were
            possible. Your decisions are your own.
          </p>
          <p>
            <ConfirmMark>any liability cap, and any consumer-law carve-out</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="ending" title="Ending the membership">
          <p>
            You may cancel as described in the billing section. We may suspend or end access if you break these terms,
            if a payment fails and stays failed, or if we stop publishing. If we suspend you for a breach, we may do so
            without a refund of the current period.
          </p>
          <p>
            <ConfirmMark>what happens to a prepaid period if publication stops</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="changes" title="Changes to these terms">
          <p>
            We may update these terms by posting the new version on this page and changing the effective date. If you
            keep using the membership after that date, you agree to the updated terms. If you do not agree, cancel
            before the new date.
          </p>
          <p>
            <ConfirmMark>whether a material change is also sent by email</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="law" title="Governing law">
          <p>
            These terms are governed by the laws of <ConfirmMark>governing-law jurisdiction</ConfirmMark>, without
            regard to conflict-of-law rules. Disputes are brought in the courts of <ConfirmMark>venue</ConfirmMark>.
            This draft does not include an arbitration clause or a class-action waiver.
          </p>
          <p>
            If a provision is held unenforceable, the rest remains in effect. These terms, the Disclaimer, and the{" "}
            <Link href="/privacy" className="underline underline-offset-4">
              Privacy Policy
            </Link>{" "}
            are the agreement for the membership. A checkout page or a marketing sentence does not add a promise that
            these terms do not make, except the price and trial length Stripe actually charges.
          </p>
        </LegalSection>

        <LegalSection id="contact" title="Contact">
          <p>
            Questions about these terms go to{" "}
            <a href="mailto:contact@white80.io" className="underline underline-offset-4">
              contact@white80.io
            </a>{" "}
            or the{" "}
            <Link href="/contact" className="underline underline-offset-4">
              contact form
            </Link>
            . <ConfirmMark>whether a dedicated legal mailbox should replace contact@white80.io</ConfirmMark>
          </p>
        </LegalSection>

        <LegalLinks current="/terms" />
      </main>
    </PublicShell>
  )
}
