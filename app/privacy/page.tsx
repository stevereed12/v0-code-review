import Link from "next/link"
import { SiteHeader } from "@/components/newsletter/site-header"
import { SiteFooter } from "@/components/white80/site-footer"

const linkStyle = "font-medium text-primary underline underline-offset-4 hover:text-foreground"

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground [--muted-foreground:#bab9af]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-10 [overflow-wrap:anywhere] sm:px-8 sm:py-16">
        <header>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Updated <time dateTime="2026-12-20">December 20, 2026</time>
          </p>
          <h1 className="mt-4 font-display text-6xl leading-none sm:text-7xl">Privacy policy</h1>
          <p className="mt-4 text-lg leading-relaxed">
            White 80 uses your email to sign you in, deliver your daily brief and help with your membership.
            We don&apos;t sell your information to advertisers or share it for third-party marketing.
          </p>
        </header>

        <section aria-labelledby="choices" className="my-8 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-7">
          <h2 id="choices" className="font-mono text-xs uppercase tracking-[0.18em] text-primary">Your choices</h2>
          <dl className="mt-3 divide-y divide-border leading-relaxed [&>div]:grid [&>div]:gap-1 [&>div]:py-3 sm:[&>div]:grid-cols-[10rem_1fr] sm:[&>div]:gap-4">
            <div>
              <dt className="font-semibold">Stop brief emails</dt>
              <dd className="text-muted-foreground">
                Select <strong className="font-medium text-foreground">Unsubscribe</strong> in a brief email and confirm.
                Your membership and billing stay the same.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Stop renewal</dt>
              <dd className="text-muted-foreground">
                Open <Link href="/account" prefetch={false} className={linkStyle}>My account</Link>, select{" "}
                <strong className="font-medium text-foreground">Cancel membership</strong> and confirm.
                You keep access through the end of your trial or billing period.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Manage your data</dt>
              <dd className="text-muted-foreground">
                <Link href="/contact" className={linkStyle}>Contact us</Link> to request access, a portable copy,
                a correction or deletion of your personal information, or to opt out of marketing.
              </dd>
            </div>
          </dl>
        </section>

        <div className="space-y-8 leading-7 text-[#d2cfc5] [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_p+p]:mt-3">
          <section>
            <h2>Sign-in and membership records</h2>
            <p>
              Supabase handles sign-in and password resets. We use session cookies to keep you signed in.
              We keep your email, account ID, plan, price, membership status, trial and billing dates, and
              any scheduled cancellation in Supabase so we can manage access to member research.
            </p>
            <p>
              You enter payment details on Stripe&apos;s checkout page. Stripe processes payments and
              provides the billing portal. We store the Stripe customer and subscription IDs to match
              payments to your account. We don&apos;t store your full card number or security code.
            </p>
          </section>
          <section>
            <h2>Email and support</h2>
            <p>
              Resend delivers the welcome email and daily brief. If you use our contact form, Resend
              forwards your name, email, topic and message to our support inbox so we can reply.
              Please keep passwords and payment details out of support messages.
            </p>
          </section>
          <section>
            <h2>Site analytics and browser storage</h2>
            <p>
              We use Vercel Web Analytics to count visits to public pages, clicks on trial offers and
              completed trial signups. We exclude sign-in, account, dashboard and checkout page views and
              remove query strings and fragments from the page URLs we send to analytics. We don&apos;t
              use third-party tracking cookies.
            </p>
            <p>
              To learn which links bring in members, we may save a campaign name, traffic source, signup
              button location and random visit ID in your browser for the session. We record campaign visits in
              Supabase and can attach these details to your Stripe checkout and subscription.
            </p>
            <p>
              Saved briefs and watchlists may use local storage in your browser. Clearing White 80 site
              data removes any copies stored there and may sign you out. Billing stays the same.
            </p>
          </section>
          <section>
            <h2>What we keep</h2>
            <p>
              We keep account information while your account is active. Canceling a membership stops
              renewal and leaves your account in place. If you unsubscribe from brief emails, we keep your
              email address, the time and how you opted out so future sends can skip your address.
            </p>
          </section>
          <section className="border-t border-border pt-7">
            <h2>Privacy questions and requests</h2>
            <p>
              Email <a href="mailto:contact@white80.io" className={linkStyle}>contact@white80.io</a> or
              use our <Link href="/contact" className={linkStyle}>contact form</Link>. Include the email
              address associated with your membership and tell us what you&apos;d like us to do.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
