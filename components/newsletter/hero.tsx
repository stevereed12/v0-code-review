import Link from "next/link"
import { SAMPLE_BRIEF_PATH } from "@/lib/growth"
import { Visitor } from "./visitor"

const start = "inline-flex min-h-12 items-center justify-center rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-[#defc6d]"
const more = "inline-flex min-h-12 items-center justify-center rounded-lg border border-[#45483c] px-5 py-3 font-medium hover:border-primary"

export function Hero() {
  return (
    <section className="px-5 pb-14 pt-12 md:pb-20 md:pt-20">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-6">
          <p className="font-mono text-xs uppercase tracking-[.13em] text-primary sm:text-sm">White 80 Pro · Daily market intelligence</p>
          <h1 className="font-display text-6xl leading-[.97] text-balance sm:text-7xl lg:text-[5.5rem]">
            Know what matters <span className="text-primary">before the open.</span>
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            Start each trading day with premarket prices, company research and the evidence that could change the outlook.
          </p>
          <Visitor member={
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard" className={start}>Open research desk</Link>
              <Link href="/account" prefetch={false} className={more}>My account</Link>
            </div>
          }>
            <div className="flex flex-wrap items-center gap-3">
              <a href="/#signup" data-placement="hero" className={start}>Start 7-day trial</a>
              <Link href={SAMPLE_BRIEF_PATH} className={more}>Read a sample</Link>
            </div>
            <p className="text-sm text-muted-foreground">$49/month after trial. Cancel anytime.</p>
          </Visitor>
        </div>
        <aside className="space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-8">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Your research desk</p>
          {[
            ["05:30 AM PT", "The Daily on trading days", "/dashboard/morning-edition"],
            ["WATCHLIST", "Compare the last two briefs on a ticker", "/dashboard/watchlist"],
            ["ARCHIVE", "Find a brief by date, symbol or topic", "/dashboard/archive"],
          ].map(([label, description, path]) => (
            <div key={label} className="border-t border-border pt-4">
              <p className="font-mono text-[13px] text-primary">{label}</p>
              <p className="mt-1 font-semibold"><Visitor member={<Link href={path} className="hover:underline">{description}</Link>}>{description}</Visitor></p>
            </div>
          ))}
        </aside>
      </div>
    </section>
  )
}
