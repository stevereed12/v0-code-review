import type { Metadata } from "next"
import { requireMorningMember } from "@/lib/morning-edition-data"
import { researchEditionSchema, type ResearchEdition } from "@/lib/research-edition"
import { buildHistory } from "@/lib/member-watchlist"
import { Watchlist } from "@/components/watchlist/watchlist"

export const metadata: Metadata = { title: "My watchlist | White 80", robots: { index: false, follow: false } }
export const dynamic = "force-dynamic"

export default async function WatchlistPage() {
  const { admin, userId } = await requireMorningMember("/dashboard/watchlist")
  const editions: ResearchEdition[] = []
  let partial = false
  try {
    const { data, error: queryError } = await admin.from("white80_morning_editions")
      .select("session_date,content").order("session_date", { ascending: false }).limit(30)
    if (queryError) partial = true
    for (const row of data ?? []) {
      const parsed = researchEditionSchema.safeParse(row.content)
      if (parsed.success && parsed.data.sessionDate === row.session_date) editions.push(parsed.data)
      else partial = true
    }
  } catch {
    partial = true
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 text-foreground sm:px-8 sm:py-12">
      <h1 className="font-display text-5xl sm:text-6xl">My watchlist<span className="text-primary">.</span></h1>
      <p className="mt-3 max-w-2xl text-foreground/80">
        Pin a ticker to compare the two most recent briefs that covered it. Pins stay in this browser for your account.
      </p>
      {partial && <p role="status" className="mt-5 rounded-lg border border-amber-300/40 p-4 text-amber-200">
        Some research could not be loaded. <a href="/dashboard/watchlist" className="underline">Try again</a>
      </p>}
      <Watchlist key={userId} memberId={userId} history={buildHistory(editions)}
        firstDate={editions.at(-1)?.sessionDate} lastDate={editions[0]?.sessionDate} />
    </main>
  )
}
