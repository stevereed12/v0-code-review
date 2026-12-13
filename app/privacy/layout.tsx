import type { Metadata } from "next"
import type { ReactNode } from "react"
import { privacyMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = privacyMetadata

export default function PrivacyLayout({ children }: { children: ReactNode }) {
  return children
}
