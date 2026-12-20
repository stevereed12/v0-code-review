import type { Metadata } from "next"
import Link from "next/link"
import { ArchiveList } from "@/components/archive/archive-list"
import { readArchive } from "@/lib/archive-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Brief archive | White 80",
  robots: { index: false, follow: false },
}

export default async function ArchivePage({ searchParams }: {
  searchParams: Promise<{ saved?: string | string[]; q?: string | string[] }>
}) {
  const params = await searchParams
  const savedOnly = params.saved === "1"
  const initialQuery = typeof params.q === "string" ? params.q.slice(0, 120) : ""
  const page = await readArchive(undefined, savedOnly)
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 text-foreground sm:px-8 md:py-14">
      <header>
        <p className="font-mono text-sm uppercase tracking-widest text-primary">White 80 Pro / The Daily</p>
        <h1 className="mt-3 font-display text-5xl sm:text-7xl">{savedOnly ? "Saved briefs" : "Brief archive"}<span className="text-primary">.</span></h1>
        <p className="mt-2 max-w-2xl text-foreground/80">Bookmarks stay in this browser for your account. Clearing site data removes them.</p>
      </header>
      <nav aria-label="Archive" className="flex gap-5 border-b border-border">
        {[["All briefs", "/dashboard/archive"], ["Saved briefs", "/dashboard/archive?saved=1"]].map(([label, path], i) => (
          <Link key={path} href={path} aria-current={savedOnly === Boolean(i) ? "page" : undefined}
            className="border-b-2 border-transparent py-3 font-medium text-foreground/80 hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary">
            {label}
          </Link>
        ))}
      </nav>
      {page.unavailable ? (
        <section className="rounded-xl border border-border bg-card p-5">
          <p role="alert">We couldn’t load the archive right now.</p>
          <a href={savedOnly ? "/dashboard/archive?saved=1" : "/dashboard/archive"} className="mt-3 inline-block font-medium text-primary underline">Try again</a>
        </section>
      ) : (
        <ArchiveList key={[page.userId, savedOnly, initialQuery].join(":")} initial={page} initialQuery={initialQuery} savedOnly={savedOnly} />
      )}
    </main>
  )
}
