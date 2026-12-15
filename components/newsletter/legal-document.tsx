import Link from "next/link"
import type { ReactNode } from "react"

export function ConfirmMark({ children }: { children: string }) {
  return (
    <strong className="font-mono text-[0.78em] font-semibold uppercase tracking-wide text-destructive">
      [CONFIRM: {children}]
    </strong>
  )
}

export function LegalDraftNotice() {
  return (
    <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm leading-relaxed">
      Draft for review. This page is not final. A red CONFIRM label is a blank for the publisher or a lawyer to
      complete. Those blanks are not terms.
    </p>
  )
}

export function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24">
      <h2 id={`${id}-heading`} className="text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <div className="mt-3 space-y-3 leading-relaxed">{children}</div>
    </section>
  )
}

export function LegalLinks({ current }: { current: "/privacy" | "/terms" | "/disclaimer" }) {
  const links = [
    { href: "/disclaimer", label: "Disclaimer" },
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Service" },
    { href: "/contact", label: "Contact" },
  ]
  return (
    <nav aria-label="Related legal pages" className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-8 text-sm">
      {links
        .filter((link) => link.href !== current)
        .map((link) => (
          <Link key={link.href} href={link.href} className="underline underline-offset-4">
            {link.label}
          </Link>
        ))}
    </nav>
  )
}
