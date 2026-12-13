import type { Metadata } from "next"
import type { ReactNode } from "react"
import { authMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = authMetadata.error

export default function AuthErrorLayout({ children }: { children: ReactNode }) {
  return children
}
