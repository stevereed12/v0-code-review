import type { Metadata } from "next"
import type { ReactNode } from "react"
import { disclaimerMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = disclaimerMetadata

export default function DisclaimerLayout({ children }: { children: ReactNode }) {
  return children
}
