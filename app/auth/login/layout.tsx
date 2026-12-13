import type { Metadata } from "next"
import type { ReactNode } from "react"
import { authMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = authMetadata.login

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children
}
