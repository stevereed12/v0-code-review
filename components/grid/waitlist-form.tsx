"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import {
  WOULD_PAY,
  emptyUtm,
  encodeUtmCookie,
  normalizeEmail,
  readUtmCookie,
  rememberUtm,
  utmFromParams,
  type GridUtm,
} from "@/lib/grid-shared"

let gridViewSent = false

function persistUtm(): GridUtm {
  const params = new URLSearchParams(window.location.search)
  const current = utmFromParams((key) => params.get(key))
  let stored = emptyUtm()
  try {
    stored = readUtmCookie(sessionStorage.getItem("grid_utm"))
  } catch {
    stored = emptyUtm()
  }
  const merged = rememberUtm(current, stored)
  try {
    sessionStorage.setItem("grid_utm", encodeUtmCookie(merged))
  } catch {
    // Private mode can block storage. The URL params still ride on this request.
  }
  return merged
}

function track(name: string, utm: GridUtm) {
  try {
    const body = JSON.stringify({
      event: name,
      path: window.location.pathname,
      ts: new Date().toISOString(),
      ...utm,
    })
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/grid-event", new Blob([body], { type: "application/json" }))
    } else {
      void fetch("/api/grid-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      })
    }
  } catch {
    // Counting must not block the form.
  }
}

export function WaitlistForm() {
  const emailRef = useRef<HTMLInputElement>(null)
  const companyRef = useRef<HTMLInputElement>(null)
  const consentRef = useRef<HTMLInputElement>(null)
  const payRef = useRef<HTMLSelectElement>(null)
  const tickersRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<"email" | "reserve" | "done">("email")
  const [error, setError] = useState("")
  const [reserveError, setReserveError] = useState("")
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (gridViewSent) return
    gridViewSent = true
    track("grid_view", persistUtm())
  }, [])

  async function post(kind: "signup" | "reserve") {
    const utm = persistUtm()
    const response = await fetch("/api/grid-waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        email: emailRef.current?.value.trim() ?? "",
        company: companyRef.current?.value ?? "",
        consent: consentRef.current?.checked === true,
        would_pay: payRef.current?.value ?? "",
        tickers: tickersRef.current?.value ?? "",
        ...utm,
      }),
    })
    if (!response.ok) throw new Error("bad")
    track(kind === "signup" ? "grid_signup" : "grid_reserve", utm)
  }

  async function join() {
    setError("")
    const email = emailRef.current?.value.trim() ?? ""
    if (!normalizeEmail(email)) {
      setError("That doesn't look like an email address. Check it and try again.")
      return
    }
    if (!consentRef.current?.checked) {
      setError("Please tick the box so we can email you.")
      return
    }
    setPending(true)
    try {
      await post("signup")
      setStep("reserve")
    } catch {
      setError("Something went wrong on our end. Try again in a minute.")
    } finally {
      setPending(false)
    }
  }

  async function reserve() {
    setReserveError("")
    setPending(true)
    try {
      await post("reserve")
      setStep("done")
    } catch {
      setReserveError("Something went wrong. Try again in a minute.")
    } finally {
      setPending(false)
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    if (step === "email") void join()
    else if (step === "reserve") void reserve()
  }

  return (
    <div className="card form" id="formcard">
      <form id="f" onSubmit={onSubmit} noValidate>
        <div id="step1" hidden={step !== "email"}>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" ref={emailRef} />
          <label className="chk" htmlFor="consent">
            <input id="consent" type="checkbox" required ref={consentRef} />
            <span>
              Email me the sample issue and launch updates about the Grid & Compute Brief. I can unsubscribe at any time.{" "}
              <span className="confirm">[CONFIRM: privacy policy link]</span>
            </span>
          </label>
          <div className="hp">
            <label>
              Leave blank
              <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" ref={companyRef} />
            </label>
          </div>
          <button id="join" type="button" onClick={() => void join()} disabled={pending}>
            Join the waitlist
          </button>
          <p id="err" className="small" role="alert" hidden={!error}>
            {error}
          </p>
        </div>
        <div id="step2" hidden={step !== "reserve"}>
          <p>
            <b>You&apos;re on the list.</b> Check your inbox for the sample issue.
          </p>
          <p>Want the founding price held for you? No card needed.</p>
          <label htmlFor="pay">What would you pay per month for this brief? (optional)</label>
          <select id="pay" ref={payRef} defaultValue="">
            <option value="">Choose one</option>
            {WOULD_PAY.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <label htmlFor="tickers">Tickers you follow (optional)</label>
          <input id="tickers" type="text" placeholder="GEV, VST, CCJ" ref={tickersRef} />
          <button id="reserve" type="button" onClick={() => void reserve()} disabled={pending}>
            Reserve my $19/mo founding price
          </button>
          <p className="small" role="alert" hidden={!reserveError}>
            {reserveError}
          </p>
        </div>
        <div id="step3" hidden={step !== "done"}>
          <p>
            <b>Reserved.</b> We&apos;ll email before launch. Nothing has been charged and nothing will be without your say-so.
          </p>
        </div>
      </form>
    </div>
  )
}
