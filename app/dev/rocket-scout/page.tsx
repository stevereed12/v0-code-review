import { readFileSync } from "node:fs"
import path from "node:path"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { RocketScout } from "@/components/metrics/rocket-scout"
import { SCOUT_FIXTURE_AS_OF, presentRocketScout } from "@/lib/metrics"

export const metadata: Metadata = {
  title: "Rocket Scout preview",
  robots: { index: false, follow: false },
}
export const dynamic = "force-dynamic"

/** Local fixture harness. Membership checks on /dashboard/rocket-scout stay unchanged. */
export default async function RocketScoutPreviewPage() {
  const host = (await headers()).get("host") ?? ""
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)) notFound()
  const raw = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/metrics/rocket_scout_latest.json"), "utf8"))
  // Fixed to the handoff date so the Nov 29 seed shows the older-than-8-days note.
  const presented = presentRocketScout(SCOUT_FIXTURE_AS_OF, raw, new Date("2026-12-15T12:00:00.000Z"))
  return (
    <>
      <p className="border-b border-border bg-card px-4 py-2 text-center text-xs text-foreground/70">
        Local fixture preview. Sign-in is not bypassed on the member route.
      </p>
      <RocketScout status={presented.status} view={presented.status === "ok" ? presented.view : undefined} />
    </>
  )
}
