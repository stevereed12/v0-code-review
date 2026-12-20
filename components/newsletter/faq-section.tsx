import Link from "next/link"
import { DELIVERY, NEWSLETTER } from "@/lib/newsletter"

const QUESTIONS = [
  {
    q: "When do the briefs arrive?",
    a: `Every trading day. The Daily is scheduled for ${DELIVERY.premarket}. No briefs on weekends or market holidays.`,
  },
  {
    q: "How are they delivered?",
    a: "By email and in your member dashboard. No personal API keys are needed.",
  },
  {q:"Are live prices and numeric rankings included?",a:"The Daily includes premarket pricing, with sources and timestamps. We don't provide live, streaming quotes, and Rocket Board and Asymmetry don't currently have numeric rankings or index scores. Rocket Board offers qualitative issuer research, and Asymmetry is a hypothetical scenario lab."},
  {
    q: "Can I cancel?",
    a: (
      <>
        Open <Link href="/account" prefetch={false} className="font-semibold text-foreground underline underline-offset-4">My account</Link>,
        choose Cancel membership and confirm. Cancel during the {NEWSLETTER.trialDays}-day trial to avoid a first charge.
        Paid members keep access through the end of the current billing period.
      </>
    ),
  },
  {
    q: "How do I unsubscribe from the emails?",
    a: "Use the unsubscribe link at the bottom of any daily brief. That stops email to that address and does not cancel a paid membership or change billing.",
  },
  {
    q: "What happens after the free trial?",
    a: "Your subscription continues at $49/month on the card you added at checkout, unless you cancel first.",
  },
  {
    q: "Is this financial advice?",
    a: "No. White 80 is a market research newsletter for informational purposes only. It is not personalized investment advice and nothing in it is a recommendation to buy or sell any security. Trading involves risk, including loss of principal. Make your own decisions.",
  },
]

export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-border px-4 py-16 md:py-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 lg:flex-row lg:gap-20">
        <h2 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl lg:w-72 lg:shrink-0">
          Questions
        </h2>
        <div className="flex flex-1 flex-col border-t border-border">
          {QUESTIONS.map((item) => (
            <details key={item.q} className="group border-b border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-foreground [&::-webkit-details-marker]:hidden">
                <span className="font-medium">{item.q}</span>
                <span
                  className="text-xl text-muted-foreground transition-transform group-open:rotate-45"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-6 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
