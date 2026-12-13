import type { Metadata } from "next"
import type { ReactNode } from "react"
import { termsMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = termsMetadata

export default function TermsLayout({ children }: { children: ReactNode }) {
  return children
}
