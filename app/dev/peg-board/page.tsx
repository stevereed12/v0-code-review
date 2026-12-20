import { readFileSync } from "node:fs"
import path from "node:path"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { PegBoard } from "@/components/metrics/peg-board"
import { PEG_FIXTURE_AS_OF, presentPegBoard } from "@/lib/metrics"

export const metadata: Metadata = {
  title: "PEG Board preview",
  robots: { index: false, follow: false },
}
export const dynamic = "force-dynamic"

/** Local fixture harness. Membership checks on /dashboard/peg-board stay unchanged. */
export default async function PegBoardPreviewPage() {
  const host = (await headers()).get("host") ?? ""
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)) notFound()
  const raw = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures/metrics/peg_board_latest.json"), "utf8"))
  const presented = presentPegBoard(PEG_FIXTURE_AS_OF, raw)
  return (
    <>
      <p className="border-b border-border bg-card px-4 py-2 text-center text-xs text-foreground/70">
        Local fixture preview. Sign-in is not bypassed on the member route.
      </p>
      <PegBoard status={presented.status} view={presented.status === "ok" ? presented.view : undefined} />
    </>
  )
}
