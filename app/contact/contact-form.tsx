"use client"

import { useState, type FormEvent } from "react"
import { Mail } from "lucide-react"
import { sendContactMessage } from "@/app/actions/contact"

const inputClass =
  "w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const form = e.currentTarget
    const formData = new FormData(form)
    const result = await sendContactMessage({
      name: String(formData.get("name") || ""),
      email: String(formData.get("email") || ""),
      subject: String(formData.get("subject") || ""),
      message: String(formData.get("message") || ""),
    })

    setLoading(false)

    if (result.error) {
      setError(result.error)
      return
    }
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Mail className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold">Message sent</h2>
        <p className="mt-2 text-sm text-muted-foreground">We&apos;ll get back to you within 24 hours.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border bg-card p-6">
      <div>
        <label htmlFor="contact-name" className="mb-1.5 block text-sm font-medium">
          Name
        </label>
        <input id="contact-name" type="text" name="name" required autoComplete="name" className={inputClass} placeholder="Your name" />
      </div>
      <div>
        <label htmlFor="contact-email" className="mb-1.5 block text-sm font-medium">
          Email
        </label>
        <input
          id="contact-email"
          type="email"
          name="email"
          required
          autoComplete="email"
          className={inputClass}
          placeholder="you@example.com"
        />
      </div>
      <div>
        <label htmlFor="contact-subject" className="mb-1.5 block text-sm font-medium">
          Topic
        </label>
        <select id="contact-subject" name="subject" required className={inputClass} defaultValue="">
          <option value="" disabled>
            Select a topic
          </option>
          <option value="general">General question</option>
          <option value="support">Technical support</option>
          <option value="billing">Billing</option>
          <option value="feature">Feature request</option>
          <option value="bug">Bug report</option>
        </select>
      </div>
      <div>
        <label htmlFor="contact-message" className="mb-1.5 block text-sm font-medium">
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          className={`${inputClass} resize-y`}
          placeholder="How can we help?"
        />
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
      >
        {loading ? "Sending..." : "Send message"}
      </button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        The form emails contact@white80.io. It is not stored as a separate database record. Unsubscribing from the brief
        is separate: use the link in a brief email.
      </p>
    </form>
  )
}
