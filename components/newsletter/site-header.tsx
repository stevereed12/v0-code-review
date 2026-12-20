"use client"

import { useSignedIn } from "./visitor"
import Link from "next/link"
import { SiteMenu } from "@/components/account/member-navigation"

const NAV = [
  { href: "/#briefs", label: "The platform" },
  { href: "/research", label: "Research" },
  { href: "/the-tape-and-the-thesis", label: "Podcast" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
]

export function SiteHeader() {
  const signedIn = useSignedIn()

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 text-foreground backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-4">
        <SiteMenu member={signedIn} />
        <Link href="/" className="mr-auto flex shrink-0 items-center gap-2" aria-label="White 80 home">
          <span className="h-2.5 w-2.5 bg-accent ring-1 ring-foreground/20" aria-hidden="true" />
          <span className="font-display text-2xl tracking-wide text-foreground">WHITE 80</span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-7">
            {NAV.filter(item => !signedIn || item.href !== "/#pricing").map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            href={signedIn ? "/account" : "/auth/login?next=/account"} prefetch={false}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-foreground hover:underline"
          >
            {signedIn ? "My account" : "Sign in"}
          </Link>
          {signedIn ? (
            <Link href="/dashboard" className="hidden rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground sm:inline-flex">
              Research desk
            </Link>
          ) : (
            <a href="/#signup" data-placement="header"
              className="inline-flex min-h-11 items-center rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85">
              Free trial
            </a>
          )}
        </div>
      </div>
    </header>
  )
}
