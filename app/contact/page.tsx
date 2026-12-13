import type { Metadata } from "next"
import { Clock, Mail, MessageSquare } from "lucide-react"
import { PublicShell } from "@/components/newsletter/public-shell"
import { contactMetadata } from "@/lib/public-metadata"
import { ContactForm } from "./contact-form"

export const metadata: Metadata = contactMetadata

const channels = [
  {
    icon: Mail,
    label: "Email",
    body: (
      <a href="mailto:contact@white80.io" className="underline underline-offset-4">
        contact@white80.io
      </a>
    ),
  },
  {
    icon: MessageSquare,
    label: "Live chat",
    body: <span>Coming soon</span>,
  },
  {
    icon: Clock,
    label: "Response time",
    body: <span>Within 24 hours</span>,
  },
]

export default function ContactPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-4xl px-4 py-16">
        <header className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">White 80</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-5xl">Get in touch</h1>
          <p className="mt-3 text-muted-foreground">
            Questions about the daily brief, a trial, or billing. The form is delivered to contact@white80.io.
          </p>
        </header>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <div className="space-y-4">
            {channels.map((channel) => {
              const Icon = channel.icon
              return (
                <div key={channel.label} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground">{channel.label.toUpperCase()}</p>
                    <div className="mt-1 text-sm">{channel.body}</div>
                  </div>
                </div>
              )
            })}
          </div>
          <ContactForm />
        </div>
      </main>
    </PublicShell>
  )
}
