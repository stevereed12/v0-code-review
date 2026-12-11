import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { isGridPageEnabled } from "@/lib/grid-flag"
import { recordGridSampleView } from "@/lib/grid-sample"
import { sampleIssueBody } from "@/lib/grid-sample-html"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export const metadata: Metadata = {
  title: { absolute: "Sample Issue 1: Pre-market edition, Thursday Dec 10, 2026 (DRAFT)" },
  description: "Draft sample issue of the Grid & Compute Brief. Not published.",
}

export default async function GridSamplePage() {
  if (!isGridPageEnabled(process.env)) notFound()
  await recordGridSampleView()
  return (
    <div className="grid-sample">
      <div dangerouslySetInnerHTML={{ __html: sampleIssueBody }} />
      <p className="grid-sample-back">
        <a href="/grid">Back to the Grid &amp; Compute Brief waitlist</a>
      </p>
    </div>
  )
}
