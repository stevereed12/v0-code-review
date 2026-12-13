import type { Metadata } from "next"
import { PageHeader } from "@/components/white80/page-header"
import { SiteFooter } from "@/components/white80/site-footer"
import { contactMetadata } from "@/lib/public-metadata"
import { ContactForm } from "./contact-form"

export const metadata: Metadata = contactMetadata

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <PageHeader currentPath="/contact" />
      <ContactForm />
      <SiteFooter />
    </div>
  )
}
