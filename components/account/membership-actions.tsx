"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { CreditCard, X } from "lucide-react"
import {
  cancelMembership,
  openBillingPortal,
  resumeMembership,
  type MembershipState,
} from "@/app/actions/newsletter-account"

type Props = {
  cancelScheduled: boolean
  accessEnds: string | null
  trial: boolean
  rate: string | null
  pastDue: boolean
  canManageBilling: boolean
  canChangeRenewal: boolean
}

const actions = { cancel: cancelMembership, resume: resumeMembership, portal: openBillingPortal }
type Intent = keyof typeof actions
type Outcome = { intent: Intent; result: MembershipState }

const button = "inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border px-5 py-3 text-[15px] font-semibold transition-colors disabled:cursor-wait disabled:opacity-65 sm:w-auto "
const primary = button + "border-primary bg-primary text-primary-foreground hover:border-[#dcff5a] hover:bg-[#dcff5a]"
const secondary = button + "border-[#484a42] bg-[#151613] text-foreground hover:border-[#808572] hover:bg-[#23251f]"
const danger = button + "border-[#ff9b87] bg-[#ff9b87] text-[#190b03] hover:bg-[#ffbcac]"

export function MembershipActions({
  cancelScheduled, accessEnds, trial, rate, pastDue, canManageBilling, canChangeRenewal,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [pending, startTransition] = useTransition()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const inFlight = useRef(false)

  // Never let an open confirmation switch from cancellation to renewal, or vice versa.
  useEffect(() => {
    dialog.current?.close()
  }, [cancelScheduled, accessEnds, rate, trial, canChangeRenewal])

  function run(intent: Intent) {
    if (inFlight.current) return
    inFlight.current = true
    setOutcome(null)
    startTransition(async () => {
      try {
        const result = await actions[intent]({ status: "idle" })
        setOutcome({ intent, result })
        // Stripe can't open in an embedded preview. Keep a normal link as a fallback.
        if (result.status === "portal" && window.self === window.top) {
          window.location.assign(result.url)
        }
      } catch {
        setOutcome({
          intent,
          result: { status: "error", message: "We couldn’t confirm the result. Refresh your account before trying again." },
        })
      } finally {
        inFlight.current = false
      }
    })
  }

  const result = outcome?.result
  const matched = outcome?.intent === (cancelScheduled ? "cancel" : "resume")
  const end = accessEnds || (trial ? "the end of your trial" : "the end of this billing period")
  return (
    <>
      <div className="flex flex-wrap items-center gap-3" aria-busy={pending}>
        {canManageBilling && (
          <button type="button" className={cancelScheduled ? secondary : primary} disabled={pending} onClick={() => run("portal")}>
            <CreditCard className="size-[18px]" aria-hidden="true" /> Manage billing
          </button>
        )}
        {canChangeRenewal && (
          <button
            type="button"
            aria-haspopup="dialog"
            className={cancelScheduled ? primary : secondary}
            disabled={pending}
            onClick={() => {
              setOutcome(null)
              dialog.current?.showModal()
            }}
          >
            {cancelScheduled ? "Keep membership" : "Cancel membership"}
          </button>
        )}
        {(!canChangeRenewal || !canManageBilling) && (
          <a href="/contact" className={secondary}>Get billing help</a>
        )}
      </div>

      {/* Only one result can be current, even when a member immediately reverses a change. */}
      <div role="status" aria-live="polite" aria-atomic="true" className="max-w-lg text-sm leading-relaxed">
        {pending ? <p className="mt-4">Please wait…</p> : (
          <>
            {result?.status === "error" && (
              <p className="mt-4 text-[#ffb39e]">
                {result.message}{" "}
                <a href="/account" className="underline underline-offset-4">Refresh account</a>
              </p>
            )}
            {result?.status === "success" && (
              <p className="mt-4 text-primary">
                {matched ? (cancelScheduled ? "Cancellation scheduled. Your membership won’t renew." : "Renewal restored.") : (
                  <>Check your updated status. <a href="/account" className="underline underline-offset-4">Refresh account</a></>
                )}
              </p>
            )}
            {result?.status === "portal" && (
              <a href={result.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-primary underline underline-offset-4">
                Open Stripe billing in a new tab
              </a>
            )}
          </>
        )}
      </div>

      {canChangeRenewal && (
        <dialog
          ref={dialog}
          aria-labelledby="membership-confirm-title"
          aria-describedby="membership-confirm-description"
          className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-[#3c4036] bg-[#181a15] p-5 text-foreground shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm sm:p-8"
        >
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id="membership-confirm-title" className="text-2xl font-semibold tracking-tight">
              {cancelScheduled ? "Keep membership?" : "Cancel membership?"}
            </h2>
            <button
              type="button"
              aria-label="Close"
              className="-mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-[#2b2e25]"
              onClick={() => dialog.current?.close()}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div id="membership-confirm-description" className="space-y-3 leading-relaxed text-[#cacbc0]">
            {cancelScheduled ? (
              <p>
                This restores automatic renewal{rate ? <> at <strong className="text-foreground">{rate}</strong></> : null}.
                {!pastDue && <> Your {trial ? "first charge" : "next renewal"} is scheduled for <strong className="text-foreground">{end}</strong>.</>}
              </p>
            ) : (
              <p>
                {pastDue ? "Cancellation takes effect at " : "You’ll keep access until "}<strong className="text-foreground">{end}</strong>.
                {trial ? " Your trial won’t convert to a paid plan." : " Your membership won’t renew."}
              </p>
            )}
            {pastDue && <p>Any outstanding balance is still due.</p>}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className={cancelScheduled ? primary : danger}
              disabled={pending}
              onClick={() => {
                dialog.current?.close()
                run(cancelScheduled ? "resume" : "cancel")
              }}
            >
              {cancelScheduled ? "Confirm renewal" : "Confirm cancellation"}
            </button>
            <button type="button" className={secondary} onClick={() => dialog.current?.close()}>Go back</button>
          </div>
        </dialog>
      )}
    </>
  )
}
