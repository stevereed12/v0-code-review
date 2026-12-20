import "server-only"
import Link from "next/link"
import { Mail } from "lucide-react"
import { DELIVERY } from "@/lib/newsletter"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { normalizeRecipient, unsubscribeToken } from "@/lib/unsubscribe"

// Resolve the authenticated address on the server. A newsletter unsubscribe is
// independent of billing, including for members receiving complimentary copies.
async function deliveryPreference() {
  try {
    const { data: { user }, error: authError } = await (await createClient()).auth.getUser()
    if (authError || !user?.email || !user.email_confirmed_at) return null

    const email = normalizeRecipient(user.email)
    const { data, error } = await createAdminClient()
      .from("email_suppressions").select("email").eq("email", email).maybeSingle()
    if (error) return null
    if (data) return { email, suppressed: true, href: null }

    const secret = process.env.WHITE80_UNSUBSCRIBE_SECRET?.trim()
    const token = secret && secret.length >= 32 ? unsubscribeToken(email, secret) : null
    return { email, suppressed: false, href: token ? "/unsubscribe?token=" + encodeURIComponent(token) : null }
  } catch {
    // A preference outage must never block the membership and cancellation controls.
    return null
  }
}

export async function DeliverySettings({ membershipStatus, profileAccess }: { membershipStatus?: string; profileAccess?: boolean } = {}) {
  const preference = await deliveryPreference()
  const eligible = membershipStatus === "active" || membershipStatus === "trialing"
  const ended = membershipStatus === "canceled" || membershipStatus === "incomplete_expired"
  const label = !preference ? "Status unavailable" : preference.suppressed ? "Unsubscribed"
    : profileAccess ? null : eligible ? "Enabled" : ended ? "Membership ended" : "Check membership"
  const notice = !preference
    ? "We couldn’t verify your delivery settings. To stop emails, use the unsubscribe link in any brief."
    : preference.suppressed
      ? "Brief emails are off for this address. To receive them again, contact support from this address."
      : !preference.href
        ? "To stop brief emails, use the unsubscribe link in any edition or contact support."
        : profileAccess
          ? "Email preferences are separate from your online research access."
        : eligible
          ? "Unsubscribing stops brief emails. Your membership and billing stay the same."
          : "Paid delivery requires an active plan or trial. You can still unsubscribe from brief emails for this address."

  return (
    <section aria-labelledby="delivery-heading">
      <h2 id="delivery-heading" className="mb-4 text-xl font-semibold tracking-tight">Email delivery</h2>
      <div className="overflow-hidden rounded-2xl border border-[#2b2d26] bg-[#131411]">
        <div className="flex flex-wrap items-center gap-3.5 px-4 py-5 sm:gap-4 sm:px-6">
          <span className="hidden size-10 shrink-0 place-items-center rounded-lg border border-[#30332b] bg-[#22241e] text-[#dadcd0] sm:grid">
            <Mail aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-[1_1_13rem]">
            <h3 className="font-semibold">The Daily</h3>
            {preference && <p className="mt-1 text-[15px] text-muted-foreground [overflow-wrap:anywhere]">{preference.email}</p>}
            <p className="mt-1 text-sm text-muted-foreground">Trading days at {DELIVERY.premarket}</p>
          </div>
          {label && <span className={`font-mono text-sm ${eligible && preference && !preference.suppressed ? "text-primary" : "text-[#deded4]"}`}>{label}</span>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[#2b2d26] bg-[#10110e] px-4 py-3 sm:px-6">
          <p className="min-w-0 flex-[1_1_20rem] text-[15px] leading-relaxed text-muted-foreground">{notice}</p>
          {preference?.href ? (
            // Native link to the existing confirmation page. Only the subsequent POST opts out.
            <a href={preference.href} rel="nofollow noreferrer" className="inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4 hover:text-primary">
              Unsubscribe from emails
            </a>
          ) : (
            <Link href="/contact" className="inline-flex min-h-11 items-center text-[15px] font-medium text-primary hover:underline">
              Contact support
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
