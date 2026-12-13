import type { Metadata } from "next"
import type { ReactNode } from "react"
import { authMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = authMetadata.signup

export default function SignupLayout({ children }: { children: ReactNode }) {
  return children
}
