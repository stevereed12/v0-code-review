import "server-only"
import { Resend } from "resend"
import { resendAudienceEnabled } from "@/lib/grid-flag"

export { resendAudienceEnabled }

export async function addGridWaitlistContact(email: string, env: Record<string, string | undefined> = process.env): Promise<void> {
  if (!resendAudienceEnabled(env)) return
  const resend = new Resend(env.RESEND_API_KEY)
  const { error } = await resend.contacts.create({
    email,
    audienceId: env.GRID_RESEND_AUDIENCE_ID!.trim(),
    unsubscribed: false,
  })
  if (error) throw new Error("Resend audience rejected the contact")
}
