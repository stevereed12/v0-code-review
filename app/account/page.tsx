import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ChevronRight, CircleHelp, ShieldCheck, UserRound } from "lucide-react"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { getSubscriberForUser, type Subscriber } from "@/lib/newsletter-subscribers"
import { MemberShell } from "@/components/account/member-navigation"
import { AccountArt } from "@/components/account/account-art"
import { MembershipActions } from "@/components/account/membership-actions"
import { DeliverySettings } from "@/components/account/delivery-settings"

export const metadata: Metadata = {
  title: "My account — White 80",
  robots: { index: false, follow: false },
}

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "America/Los_Angeles" })
function dateLabel(iso: string | null) {
  return iso && Number.isFinite(Date.parse(iso)) ? dateFormatter.format(new Date(iso)) : null
}

const primary = "inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-primary px-5 py-3 text-[15px] font-semibold text-primary-foreground hover:bg-[#dcff5a] sm:w-auto"
const secondary = "inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-[#484a42] bg-[#151613] px-5 py-3 text-[15px] font-semibold text-foreground hover:border-[#808572] hover:bg-[#23251f] sm:w-auto"

export default async function AccountPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login?next=/account")

  // A failed lookup must never send a paying member to another checkout.
  let subscriber: Subscriber | null = null
  let unavailable = false
  try {
    subscriber = await getSubscriberForUser(user, { throwOnError: true })
  } catch {
    console.error("Account membership lookup failed")
    unavailable = true
  }

  // A legacy profile may still have research access after a separately billed
  // trial ends. Check the same profile flag as the research pages, without
  // granting access, changing a plan or inferring that email delivery is on.
  let profileAccess = false
  if (!unavailable && (!subscriber || subscriber.status === "canceled" || subscriber.status === "incomplete_expired")) {
    try {
      const { data, error } = await createAdminClient().from("profiles")
        .select("subscription_status").eq("id", user.id).maybeSingle()
      if (error) throw error
      profileAccess = data?.subscription_status === "active" || data?.subscription_status === "trialing"
    } catch {
      if (!subscriber) unavailable = true
    }
  }

  return (
    <MemberShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 text-foreground [--muted-foreground:#b3b3a9] [overflow-wrap:anywhere] sm:px-8 sm:py-12 xl:px-16 xl:py-16">
        <h1 className="mb-5 font-display text-5xl uppercase leading-none sm:mb-7 sm:text-6xl xl:text-7xl">
          My account<span className="text-primary" aria-hidden="true">.</span>
        </h1>
        <div className="space-y-8 sm:space-y-9">
          <section aria-label="Membership" className="relative isolate overflow-hidden rounded-2xl border border-[#34382c] bg-[#161712] px-5 py-6 sm:p-8 xl:p-10">
            <AccountArt />
            <div className="relative z-10">
              {subscriber ? <Membership subscriber={subscriber} profileAccess={profileAccess} /> : profileAccess ? <ResearchAccess /> : <MissingPlan unavailable={unavailable} />}
            </div>
          </section>
          <DeliverySettings membershipStatus={subscriber?.status} profileAccess={profileAccess} />
          <AccountDetails email={user.email} enrolled={dateLabel(subscriber?.enrolled_at ?? null)} />
        </div>
      </main>
    </MemberShell>
  )
}

function MissingPlan({ unavailable }: { unavailable: boolean }) {
  return (
    <>
      <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        {unavailable ? "Membership details unavailable" : "No membership on this account"}
      </h2>
      <p className="mt-3 max-w-lg leading-relaxed text-[#cacbc0]">
        {unavailable
          ? "We couldn’t check your billing status. Try again or contact support before starting a new plan."
          : "Already subscribed? Sign in with the email you used at checkout. If you still can’t find your plan, contact support before subscribing again."}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {unavailable ? (
          <a href="/account" className={primary}>Try again</a>
        ) : (
          <Link href="/pricing" className={primary}>View plans</Link>
        )}
        <Link href="/contact" className={secondary}>Account help</Link>
      </div>
    </>
  )
}

function ResearchAccess({ ended = false }: { ended?: boolean }) {
  return (
    <>
      <p className="font-mono text-xs uppercase tracking-widest text-primary">Research access active</p>
      <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">The Daily</h2>
      <p className="mt-2 max-w-md leading-relaxed text-[#cacbc0]">
        {ended ? "Your subscription ended. No upcoming renewals. Your profile still gives you access to member research." : "You can read member research through your profile. No recurring plan is linked to this account."}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/dashboard/morning-edition" className={primary}>Read The Daily</Link>
        <Link href="/dashboard/archive" className={secondary}>Browse archive</Link>
      </div>
    </>
  )
}

function Membership({ subscriber: s, profileAccess }: { subscriber: Subscriber; profileAccess: boolean }) {
  const ended = s.status === "canceled" || s.status === "incomplete_expired"
  if (ended && profileAccess) return <ResearchAccess ended />
  const trial = s.status === "trialing"
  const scheduled = !ended && s.cancel_at_period_end
  const due = s.status === "past_due" || s.status === "unpaid"
  const periodEnd = dateLabel(s.current_period_end)
  const trialEnd = dateLabel(s.trial_end)
  const accessEnds = periodEnd ?? (trial ? trialEnd : null)
  const rate = Number.isFinite(s.price_cents) && s.billing_interval
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: s.price_cents % 100 ? 2 : 0 }).format(s.price_cents / 100) + " / " + s.billing_interval
    : null

  let status = s.status.replace(/_/g, " ")
  let schedule = "Review billing details in Stripe"
  if (ended) {
    status = "Membership ended"
    schedule = "No upcoming renewals"
  } else if (scheduled) {
    status = "Cancellation scheduled"
    schedule = accessEnds ? "Access ends " + accessEnds : "Ends after the current period"
  } else if (trial) {
    status = "Free trial"
    if (trialEnd || periodEnd) schedule = "First charge on " + (trialEnd || periodEnd)
  } else if (s.status === "active") {
    status = "Active membership"
    if (periodEnd) schedule = "Renews " + periodEnd
  } else if (due) {
    status = "Payment past due"
    schedule = "Review your payment method"
  }
  const healthy = !scheduled && (trial || s.status === "active")

  return (
    <>
      <p className={`flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-widest sm:text-[13px] ${healthy ? "text-primary" : "text-[#ffca84]"}`}>
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" />
        {status}
      </p>
      <h2 className="mt-4 text-[2rem] font-semibold leading-tight tracking-[-0.05em] sm:text-[2.75rem]">{s.plan}</h2>
      <p className="mt-2 flex flex-col gap-1 text-[15px] text-[#cacbc0] sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:text-[17px]">
        {!ended && rate && (
          <>
            <span className="font-medium text-foreground">{rate}</span>
            <span aria-hidden="true" className="hidden size-1 rounded-full bg-[#939588] sm:block" />
          </>
        )}
        <span>{schedule}</span>
      </p>
      {due && scheduled && <p className="mt-2 text-sm text-[#ffca84]">A payment is still past due. Check Stripe for the balance.</p>}
      <div className="mt-6 sm:mt-8">
        {ended ? (
          <div className="flex flex-wrap gap-3">
            <Link href="/pricing" className={primary}>Rejoin White 80</Link>
            <Link href="/contact" className={secondary}>Account help</Link>
          </div>
        ) : (
          <MembershipActions
            cancelScheduled={scheduled}
            accessEnds={accessEnds}
            trial={trial}
            rate={rate}
            pastDue={due}
            canManageBilling={Boolean(s.stripe_customer_id)}
            canChangeRenewal={Boolean(s.stripe_subscription_id)}
          />
        )}
      </div>
    </>
  )
}

const row = "group flex w-full items-center gap-3.5 px-4 py-5 text-left hover:bg-[#1a1d17] focus-visible:outline-offset-[-3px] sm:gap-4 sm:px-6"
const icon = "hidden size-10 shrink-0 place-items-center rounded-lg border border-[#30332b] bg-[#22241e] text-[#dadcd0] min-[375px]:grid"
const support = [
  { href: "/privacy", title: "Privacy & data", detail: "See how we use your information and how to request a copy or deletion.", Icon: ShieldCheck },
  { href: "/contact", title: "Help & support", detail: "Get help with billing, access or a missing brief.", Icon: CircleHelp },
]

function AccountDetails({ email, enrolled }: { email?: string; enrolled: string | null }) {
  return (
    <section aria-labelledby="account-details">
      <h2 id="account-details" className="mb-4 text-xl font-semibold tracking-tight">Account details</h2>
      <div className="divide-y divide-[#2b2d26] overflow-hidden rounded-2xl border border-[#2b2d26] bg-[#131411]">
        <details className="group/profile">
          <summary className={row + " cursor-pointer list-none [&::-webkit-details-marker]:hidden"}>
            <span className={icon}><UserRound className="size-5" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Profile &amp; sign-in</span>
              <span className="mt-1 block text-[15px] text-muted-foreground">{email || "Sign-in email unavailable"}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-[#afb3a4] group-hover:text-primary group-open/profile:rotate-90" aria-hidden="true" />
          </summary>
          <div className="space-y-2 border-t border-[#2b2d26] bg-[#10110e] px-4 py-4 text-[15px] text-muted-foreground sm:px-6">
            {enrolled && <p>First enrolled on {enrolled}.</p>}
            <p>Use the email from your checkout to sign in. Contact support if you need to change it.</p>
            <Link href="/auth/forgot-password" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">Reset password</Link>
          </div>
        </details>
        {support.map(({ href, title, detail, Icon }) => (
          <Link key={href} href={href} className={row}>
            <span className={icon}><Icon className="size-5" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{title}</span>
              <span className="mt-1 block text-[15px] text-muted-foreground">{detail}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-[#afb3a4] group-hover:text-primary" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  )
}
