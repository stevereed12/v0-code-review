"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Suspense, type ReactNode } from "react"
import {
  Archive, AudioLines, Bookmark, BookOpen, ChartNoAxesCombined, ChartSpline, CircleHelp,
  CircleUserRound, LayoutDashboard, Menu, Newspaper, Rocket, ShieldCheck, Star, X,
  type LucideIcon,
} from "lucide-react"
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { SignOutButton } from "./sign-out-button"

type Entry = [string, string, LucideIcon]
const desk: Entry[] = [
  ["/dashboard/morning-edition", "The Daily", Newspaper],
  ["/dashboard/archive", "Brief archive", Archive],
  ["/dashboard/archive?saved=1", "Saved briefs", Bookmark],
  ["/dashboard/watchlist", "My watchlist", Star],
  ["/dashboard/rocket-board", "Rocket Board", Rocket],
  ["/dashboard/asymmetry", "Asymmetry Index", ChartSpline],
  ["/research", "Research guides", BookOpen],
  ["/the-tape-and-the-thesis", "Podcast", AudioLines],
]
const account: Entry[] = [
  ["/account", "My account", CircleUserRound],
  ["/privacy", "Privacy & data", ShieldCheck],
  ["/contact", "Help & support", CircleHelp],
]
const publicPages: Entry[] = [
  ["/#briefs", "The platform", LayoutDashboard],
  ["/sample-brief", "Sample brief", ChartNoAxesCombined],
  ["/research", "Research guides", BookOpen],
  ["/the-tape-and-the-thesis", "Podcast", AudioLines],
  ["/#pricing", "Pricing", ChartSpline],
  ["/#faq", "FAQ", CircleHelp],
  ["/terms", "Terms", BookOpen],
]

export function Brand() {
  return (
    <Link href="/" aria-label="White 80 home" className="inline-flex shrink-0 items-center gap-2 font-display text-3xl leading-none tracking-wide text-foreground">
      <span aria-hidden="true" className="mb-1 size-3 bg-[#c8ff00]" />WHITE 80
    </Link>
  )
}

function Links({ title, entries, current, drawer }: { title: string; entries: Entry[]; current: string; drawer: boolean }) {
  return (
    <nav aria-label={title} className="space-y-1">
      <p className="mb-2 px-3 font-mono text-xs uppercase tracking-[.15em] text-muted-foreground">{title}</p>
      {entries.map(([url, label, Icon]) => {
        const item = (
          <Link href={url} key={url} prefetch={false} aria-current={current === url ? "page" : undefined}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#c6c7be] hover:bg-muted hover:text-foreground aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary">
            <Icon className="size-5 shrink-0" aria-hidden="true" strokeWidth={1.65} />{label}
          </Link>
        )
        return drawer ? <SheetClose key={url} asChild>{item}</SheetClose> : item
      })}
    </nav>
  )
}

function Rail({ drawer = false, member = true }: { drawer?: boolean; member?: boolean }) {
  const path = usePathname()
  const query = useSearchParams()
  const current = path === "/dashboard/archive" && query.get("saved") === "1" ? path + "?saved=1"
    : path.startsWith("/research/") ? "/research" : path
  return (
    <div className="flex min-h-full flex-col gap-6 px-4 py-6 [--muted-foreground:#aaa99f]">
      <div className="flex items-center justify-between px-3 pt-1">
        {drawer ? <SheetTitle asChild><div><Brand /></div></SheetTitle> : <Brand />}
        {drawer && <SheetClose aria-label="Close menu" className="grid size-11 place-items-center rounded-lg hover:bg-muted"><X aria-hidden="true" size={20} /></SheetClose>}
      </div>
      <Links title={member ? "Research desk" : "Explore"} entries={member ? desk : publicPages} current={current} drawer={drawer} />
      <Links title="Membership" entries={account} current={current} drawer={drawer} />
      <div className="mt-auto border-t border-border pt-4">
        {member ? <SignOutButton /> : (
          <SheetClose asChild>
            <Link href="/#signup" className="block rounded-lg bg-primary px-4 py-3 text-center font-semibold text-primary-foreground">Start free trial</Link>
          </SheetClose>
        )}
      </div>
    </div>
  )
}

export function SiteMenu({ member = false }: { member?: boolean }) {
  return (
    <Sheet>
      <SheetTrigger type="button" aria-label="Open navigation" className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-muted">
        <Menu aria-hidden="true" className="size-[22px]" />
      </SheetTrigger>
      <SheetContent side="left" aria-describedby={undefined} className="block w-[min(88vw,19rem)] overflow-y-auto bg-[#10110f] p-0 text-foreground [&>button]:hidden">
        <Suspense fallback={<SheetTitle className="p-6">White 80</SheetTitle>}><Rail drawer member={member} /></Suspense>
      </SheetContent>
    </Sheet>
  )
}

export function MemberShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground [--muted-foreground:#b4b4a9] lg:pl-64">
      <a className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-background focus:p-3" href="#member-content">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-64 overflow-y-auto border-r border-border bg-[#10110f] lg:block">
        <Suspense fallback={<Link href="/account" className="block p-6">My account</Link>}><Rail /></Suspense>
      </aside>
      <header className="sticky top-0 z-40 flex items-center gap-2 border-b border-border bg-background/95 px-3 py-2 backdrop-blur-md lg:hidden">
        <SiteMenu member /><Brand />
        <Link href="/account" prefetch={false} className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary/10 px-3 text-sm font-semibold text-primary">
          <CircleUserRound className="hidden size-5 sm:block" aria-hidden="true" />My account
        </Link>
      </header>
      <div id="member-content" tabIndex={-1} className="min-w-0 outline-none">{children}</div>
    </div>
  )
}
