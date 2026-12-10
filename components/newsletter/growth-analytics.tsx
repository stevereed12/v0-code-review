"use client"

import { useEffect, type ComponentProps } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next"
import { track } from "@vercel/analytics"
import { isPublicGrowthPage, organicSearchCampaign, readCampaign, readCampaignVisitId, type Campaign } from "@/lib/growth"

const CAMPAIGN_KEY = "white80-campaign"
const PLACEMENT_KEY = "white80-trial-placement"
const VISIT_KEY = "white80-campaign-visit"
const RECORDED_KEY = "white80-campaign-visit-recorded"
let pendingVisit: string | null = null

export function getCampaign(): Campaign | null {
  const params = new URLSearchParams(window.location.search)
  const current = readCampaign((key) => params.get(key)) ?? organicSearchCampaign(document.referrer)
  try {
    const stored = JSON.parse(sessionStorage.getItem(CAMPAIGN_KEY) ?? "null")
    const saved = readCampaign((key) => stored?.[key])
    const campaign = saved ?? current
    if (campaign && !saved) sessionStorage.setItem(CAMPAIGN_KEY, JSON.stringify(campaign))
    return campaign
  } catch {
    return current
  }
}

function recordCampaignVisit(campaign: Campaign | null): string | null {
  if (!campaign || !isPublicGrowthPage(window.location.pathname)) return null
  try {
    const id = readCampaignVisitId(sessionStorage.getItem(VISIT_KEY)) ?? crypto.randomUUID()
    sessionStorage.setItem(VISIT_KEY, id)
    if (pendingVisit === id || sessionStorage.getItem(RECORDED_KEY) === id) return id
    pendingVisit = id
    void fetch("/api/acquisition/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...campaign }),
      keepalive: true,
    }).then(response => {
      if (response.ok) sessionStorage.setItem(RECORDED_KEY, id)
    }).catch(() => {}).finally(() => { if (pendingVisit === id) pendingVisit = null })
    return id
  } catch {
    return null
  }
}

export function addCheckoutAttribution(form: HTMLFormElement) {
  const campaign = getCampaign()
  const campaignVisitId = recordCampaignVisit(campaign)
  let placement = "signup"
  try {
    placement = sessionStorage.getItem(PLACEMENT_KEY) ?? placement
  } catch {}
  for (const [key, value] of Object.entries({ placement, ...campaign, campaign_visit_id: campaignVisitId ?? "" })) {
    const input = form.elements.namedItem(key)
    if (input instanceof HTMLInputElement) input.value = value
  }
}

function isGridPath(pathname: string | null | undefined): boolean {
  return pathname === "/grid" || !!pathname?.startsWith("/grid/")
}

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url, window.location.origin)
  url.search = ""
  url.hash = ""
  if (isGridPath(url.pathname)) return null
  if (event.type === "pageview" && /^\/(auth|account|dashboard|onboarding|subscribed|checkout)(\/|$)/.test(url.pathname)) return null
  return { ...event, url: url.toString() }
}

export function GrowthAnalytics() {
  const pathname = usePathname()
  const grid = isGridPath(pathname)
  useEffect(() => {
    if (pathname && !grid && isPublicGrowthPage(pathname)) recordCampaignVisit(getCampaign())
  }, [pathname, grid])
  useEffect(()=>{
    if (grid) return
    const handler=(event:MouseEvent)=>{const el=event.target instanceof Element?event.target.closest("[data-placement]"):null;const placement=el?.getAttribute("data-placement");if(!placement)return;trackGrowth("Trial CTA Clicked",getCampaign()?.utm_source??"untagged",placement);try{sessionStorage.setItem(PLACEMENT_KEY,placement)}catch{}}
    document.addEventListener("click",handler);return()=>document.removeEventListener("click",handler)
  },[grid])
  if (grid || process.env.NODE_ENV !== "production") return null
  return <Analytics beforeSend={beforeSend} />
}

export function trackGrowth(event: string, channel: string, placement: string) {
  try { track(event, { channel, placement }) } catch {}
}

export function TrialLink({ placement, ...props }: Omit<ComponentProps<typeof Link>, "href" | "onClick"> & { placement: string }) {
  return (
    <Link
      {...props}
      href="/#signup"
      onClick={() => {
        trackGrowth("Trial CTA Clicked", getCampaign()?.utm_source ?? "untagged", placement)
        try { sessionStorage.setItem(PLACEMENT_KEY, placement) } catch {}
      }}
    />
  )
}

export function TrialCompleted({ eventKey, channel, placement }: { eventKey: string; channel: string; placement: string }) {
  useEffect(() => {
    try {
      const key = `white80-trial-${eventKey}`
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, "1")
    } catch {}
    trackGrowth("Trial Checkout Completed", channel, placement)
  }, [eventKey, channel, placement])
  return null
}
