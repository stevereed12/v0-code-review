import type { Metadata } from "next"
import type { ReactNode } from "react"
import { authMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = authMetadata.forgotPassword

export default function ForgotPasswordLayout({ children }: { children: ReactNode }) {
  return children
}
