import { ResearchView } from "@/components/research-edition"
import { morningEditionPreview } from "@/lib/morning-edition-preview"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Morning edition preview",
  robots: { index: false, follow: false },
}
export const dynamic = "force-dynamic"

/** Local fixture harness. Membership checks on /dashboard stay unchanged. */
export default async function MorningEditionPreviewPage() {
  const host = (await headers()).get("host") ?? ""
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)) notFound()
  return (
    <>
      <p className="border-b border-border bg-card px-4 py-2 text-center text-xs text-foreground/70">
        Local fixture preview of the daily research edition. Sign-in is not bypassed on the member route.
      </p>
      <ResearchView edition={morningEditionPreview} mode="daily" />
    </>
  )
}
