import "server-only"
import Link from "next/link"
import { X_HANDLE, X_PROFILE } from "@/lib/growth"
import { postalAddressFromEnv } from "@/lib/postal-address"

const PRODUCT_LINKS = [
  { href: "/#briefs", label: "The Platform" },
  { href: "/research", label: "Research Guides" },
  { href: "/the-tape-and-the-thesis", label: "Podcast" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
]

const COMPANY_LINKS = [
  { href: X_PROFILE, label: "X / @"+X_HANDLE },
  { href: "/contact", label: "Contact" },
  { href: "/disclaimer", label: "Disclaimer" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
]

export function SiteFooter() {
  const postalAddress = postalAddressFromEnv(process.env.WHITE80_POSTAL_ADDRESS)

  return (
    <footer className="border-t border-[#262620] bg-[#0a0a0a]">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="flex flex-col md:flex-row justify-between gap-10">
          {/* Brand */}
          <div className="max-w-xs">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2.5 h-2.5 bg-[#c8ff00]" />
              <span className="font-display text-2xl tracking-wide text-[#f4f0e6]">WHITE 80</span>
            </div>
            <p className="font-mono text-xs text-[#6e6a5e] leading-relaxed">
              Intelligence is the position. A daily premarket brief, delivered before the open.
            </p>
          </div>

          {/* Links */}
          <div className="flex gap-16">
            <nav aria-label="Product">
              <h3 className="font-mono text-[10px] tracking-[0.2em] text-[#6e6a5e] mb-4">PRODUCT</h3>
              <ul className="flex flex-col gap-2.5">
                {PRODUCT_LINKS.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="font-mono text-xs text-[#f4f0e6]/70 hover:text-[#c8ff00] transition-colors"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Company">
              <h3 className="font-mono text-[10px] tracking-[0.2em] text-[#6e6a5e] mb-4">COMPANY</h3>
              <ul className="flex flex-col gap-2.5">
                {COMPANY_LINKS.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="font-mono text-xs text-[#f4f0e6]/70 hover:text-[#c8ff00] transition-colors"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <p className="mt-10 max-w-3xl font-mono text-[11px] leading-relaxed text-[#6e6a5e]">
          White 80 is for informational purposes only and is not financial advice. Nothing published by White 80
          is a recommendation to buy, sell, or hold any security. Content is not personalized to your financial
          situation. Trading and investing involve risk, including the loss of principal. Past performance does
          not guarantee future results.{" "}
          <Link href="/disclaimer" className="underline decoration-[#6e6a5e] underline-offset-2 hover:text-[#c8ff00]">
            Read the full disclaimer
          </Link>
          .
        </p>

        {postalAddress ? (
          <p className="mt-6 max-w-3xl font-mono text-[11px] leading-relaxed text-[#6e6a5e]">
            {postalAddress}
          </p>
        ) : null}
        <p
          className={
            postalAddress
              ? "mt-3 max-w-3xl font-mono text-[11px] leading-relaxed text-[#6e6a5e]"
              : "mt-6 max-w-3xl font-mono text-[11px] leading-relaxed text-[#6e6a5e]"
          }
        >
          To stop the daily brief, use the unsubscribe link in any edition email. Unsubscribing stops email to that
          address and does not cancel a paid membership.
        </p>

        <div className="mt-6 pt-6 border-t border-[#262620] flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <p className="font-mono text-[10px] text-[#6e6a5e]">
            © {new Date().getFullYear()} White 80. All rights reserved.
          </p>
          <p className="font-mono text-[10px] text-[#6e6a5e]">
            For informational purposes only. Not financial advice.
          </p>
        </div>
      </div>
    </footer>
  )
}
