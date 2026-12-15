import Link from "next/link"
import { ConfirmMark, LegalDraftNotice, LegalLinks, LegalSection } from "@/components/newsletter/legal-document"
import { PublicShell } from "@/components/newsletter/public-shell"

export default function PrivacyPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl space-y-10 px-4 py-16">
        <header className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">White 80 / Legal</p>
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">
            Effective date: <ConfirmMark>effective date</ConfirmMark>
          </p>
          <LegalDraftNotice />
        </header>

        <LegalSection id="who" title="Who we are">
          <p>
            White 80 is a paid daily pre-market research brief published at white80.io, with a member site and an email
            edition. This policy describes that newsletter, the membership, the website, and the email we send about
            them.
          </p>
          <p>
            The operator is <ConfirmMark>legal name of the operator</ConfirmMark>. Notices can be sent to the postal
            address shown in the site footer. <ConfirmMark>mailing address for legal notices</ConfirmMark> The
            operator is established in <ConfirmMark>country where the operator is established</ConfirmMark>.
          </p>
          <p>
            White 80 Pro does not ask you to bring your own market-data or model API keys. This policy does not describe
            a product built that way.
          </p>
        </LegalSection>

        <LegalSection id="you-provide" title="Information you provide">
          <p>Depending on what you do on the site, we receive:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <span className="font-medium">Trial signup.</span> The email address you enter to start checkout.
            </li>
            <li>
              <span className="font-medium">Member account.</span> That same email, plus a password you choose. Supabase
              Auth stores the password as a hash. We do not see the password itself. Password-reset messages are sent by
              Supabase Auth.
            </li>
            <li>
              <span className="font-medium">Contact form.</span> Your name, email, a topic (general, support, billing,
              feature request, or bug), and the message. We email that to contact@white80.io through Resend. We do not
              write the message into our database. The reply-to address on that mail is the email you typed.
            </li>
          </ul>
          <p>
            We do not ask for a portfolio, income, or risk questionnaire in order to produce the brief.
          </p>
        </LegalSection>

        <LegalSection id="payments" title="Payments through Stripe">
          <p>
            Checkout is a Stripe-hosted page. You add a card there to start the 7-day free trial. Stripe collects the
            payment details its checkout requires, which can include the cardholder name and billing details. White 80
            does not receive or store your full card number or card security code.
          </p>
          <p>
            Stripe tells us the customer email, a customer id, a subscription id, and the subscription&apos;s status and
            dates. We also send Stripe the product name and, when your browser has them, campaign labels (source,
            medium, and campaign), the place on the site where you started, and an anonymous visit id. Those labels can
            be stored on the Stripe Checkout session.
          </p>
          <p>
            From the account page you can open Stripe&apos;s billing portal to update the payment method and manage
            billing. That portal is Stripe&apos;s. Stripe&apos;s privacy notice is at{" "}
            <a href="https://stripe.com/privacy" className="underline underline-offset-4">
              stripe.com/privacy
            </a>
            .
          </p>
        </LegalSection>

        <LegalSection id="membership-records" title="Membership records we store">
          <p>
            Supabase holds the account and the membership. For a newsletter subscription we store the email, the account
            id once you create a password, the Stripe customer and subscription ids, the plan name, tier, price, billing
            interval, status (such as trialing, active, past due, or canceled), trial end, current period end, whether
            cancellation is scheduled, canceled-at and enrolled-at times, and, if you unsubscribe from email, the time
            you opted out.
          </p>
          <p>
            An account profile may also store the Stripe customer id, subscription id, subscription status, and period
            end. If an unsubscribe matches an account, we store the email opt-out time on that profile as well. Billing
            status is not changed by an email opt-out.
          </p>
        </LegalSection>

        <LegalSection id="email" title="Email, unsubscribe, and suppression">
          <p>
            Resend delivers the welcome email after checkout, from the brief address (brief@white80.io unless the
            operator has set a different from-address) with reply-to contact@white80.io. Resend also delivers contact-form
            messages to contact@white80.io. Resend&apos;s privacy notice is at{" "}
            <a href="https://resend.com/legal/privacy-policy" className="underline underline-offset-4">
              resend.com/legal/privacy-policy
            </a>
            .
          </p>
          <p>
            The daily brief is an email to the address on the membership. Each brief is meant to include an unsubscribe
            link. The link carries a signed token for that email address. Opening it shows a confirmation page for that
            address. Confirming, or using a mail app&apos;s one-click unsubscribe, writes the address to a suppression
            list with the time and whether it was a page confirmation or one-click. We also mark the membership email as
            opted out.
          </p>
          <p>
            That stops further brief email to the address. It does not cancel the paid membership and it does not change
            what Stripe bills. To cancel billing, use{" "}
            <Link href="/account" className="underline underline-offset-4">
              My account
            </Link>
            . We keep the suppression record so a later send can skip that address. The unsubscribe page is not indexed.
          </p>
          <p>
            <ConfirmMark>whether the daily brief itself is sent through Resend</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="analytics" title="Analytics, cookies, and campaign measurement">
          <p>
            In production the site loads Vercel Web Analytics. Vercel does not set an analytics cookie. It may derive a
            hash from the request so it can count a visitor during that day, and it says the hash is discarded after 24
            hours and is not used to follow someone across websites. A page view can include the path, referrer,
            browser, device, operating system, and a coarse location.
          </p>
          <p>
            Before a page view is sent, we remove the query string and the fragment. We do not send page views for
            sign-in, account, dashboard, onboarding, checkout, or the post-checkout page. We also record that a trial
            button was used, that checkout was submitted or ready, or that a trial checkout finished, with a channel
            label (for example search, or &quot;untagged&quot;) and a placement such as the header or the pricing
            section. Those events do not include your email address.
          </p>
          <p>
            If you open a public marketing page with a campaign link, or from a recognized search referrer, the browser
            keeps the campaign label in session storage for that tab. On the home page, research guides, podcast page,
            and sample brief, we may store an anonymous visit id with the source, medium, and campaign name. That row
            does not include your name or email. If you start checkout in the same browser session, the visit id and
            campaign labels may be attached to the Stripe session, as described above.
          </p>
          <p>
            When you sign in, Supabase Auth sets cookies that keep your session. Those cookies are required for the
            member account. We do not use third-party advertising cookies, and we do not sell personal information.
            Vercel&apos;s privacy notice is at{" "}
            <a href="https://vercel.com/legal/privacy-policy" className="underline underline-offset-4">
              vercel.com/legal/privacy-policy
            </a>
            .
          </p>
        </LegalSection>

        <LegalSection id="use" title="How we use information">
          <p>We use the information above to:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Start and run the trial and the $49-a-month membership, and show it on your account page.</li>
            <li>Send the welcome email and the daily brief, and stop the brief when you unsubscribe.</li>
            <li>Answer contact-form and support messages.</li>
            <li>Measure which public pages and campaigns lead to a trial, without putting your email in the analytics event.</li>
            <li>Keep the site reliable, prevent abuse, and fix failures.</li>
            <li>Meet legal, tax, and accounting duties that apply to the payments we take.</li>
          </ul>
          <p>
            We do not use your information to tailor the brief to you, and we do not use it as a personal financial
            profile.
          </p>
        </LegalSection>

        <LegalSection id="sharing" title="Who processes it">
          <p>We share information with the companies that run the product. We do not sell it, and we do not share it with advertisers.</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Stripe processes payment, customer, subscription, invoice, and billing-portal data.</li>
            <li>Resend processes the welcome email and contact-form email we send through it.</li>
            <li>
              Supabase stores the account, membership, suppression list, and anonymous campaign visits, and it handles
              sign-in. Its privacy notice is at{" "}
              <a href="https://supabase.com/privacy" className="underline underline-offset-4">
                supabase.com/privacy
              </a>
              .
            </li>
            <li>Vercel hosts the site and provides Web Analytics. Hosting logs can include an IP address and the request path.</li>
          </ul>
          <p>
            Those providers may process information in the United States and in other countries where they operate. We
            do not store visitor IP addresses in the campaign-visit table.
          </p>
        </LegalSection>

        <LegalSection id="retention" title="How long we keep it">
          <p>
            We keep the account and membership while the account exists, and afterward for as long as we need the
            records to finish billing, handle a dispute, or meet tax and accounting duties. We keep a suppression record
            so an unsubscribed address is not mailed again. Contact-form messages stay in the contact@white80.io mailbox,
            not in our database. Anonymous campaign visits stay so we can measure public campaigns. Vercel keeps hosting
            logs on its own schedule.
          </p>
          <p>
            <ConfirmMark>retention periods for membership, mailbox, suppression, analytics, and logs</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="security" title="Security">
          <p>
            Checkout and card data are handled by Stripe. Passwords are stored by Supabase Auth as hashes. The site is
            served over HTTPS. No method of storage or transmission is perfectly secure.
          </p>
        </LegalSection>

        <LegalSection id="choices" title="Your choices and requests">
          <p>You can:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>See the email and membership on your account page, cancel or resume the membership there, and update the card in the Stripe billing portal.</li>
            <li>Stop brief email with the unsubscribe link. That does not delete the account or cancel billing.</li>
            <li>Ask us to correct the email on the account, or to send you a copy of the membership record we hold.</li>
            <li>Ask us to delete the account.</li>
          </ul>
          <p>
            Email{" "}
            <a href="mailto:contact@white80.io" className="underline underline-offset-4">
              contact@white80.io
            </a>{" "}
            or use the{" "}
            <Link href="/contact" className="underline underline-offset-4">
              contact form
            </Link>
            . That is the mailbox the site actually sends from and to. We may deny a request we cannot verify, or keep a
            billing or suppression record after deletion so we can honor an opt-out and our payment duties.
          </p>
          <p>
            <ConfirmMark>how access, correction, and deletion requests are fulfilled</ConfirmMark>{" "}
            <ConfirmMark>whether a dedicated privacy mailbox should replace contact@white80.io</ConfirmMark>{" "}
            <ConfirmMark>whether any state privacy notice should be added</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="children" title="Children">
          <p>
            White 80 is not directed at children under 13, and we do not knowingly collect their personal information.
            The membership draft is for adults. See the{" "}
            <Link href="/terms" className="underline underline-offset-4">
              Terms of Service
            </Link>{" "}
            for the age placeholder.
          </p>
        </LegalSection>

        <LegalSection id="changes" title="Changes">
          <p>
            We will post updates on this page and change the effective date.{" "}
            <ConfirmMark>whether a material change is also sent by email</ConfirmMark>
          </p>
        </LegalSection>

        <LegalSection id="contact" title="Contact">
          <p>
            Privacy questions go to{" "}
            <a href="mailto:contact@white80.io" className="underline underline-offset-4">
              contact@white80.io
            </a>
            . Please do not send account passwords or full card numbers.
          </p>
        </LegalSection>

        <LegalLinks current="/privacy" />
      </main>
    </PublicShell>
  )
}
