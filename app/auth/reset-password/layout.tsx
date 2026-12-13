import type { Metadata } from "next"
import type { ReactNode } from "react"
import { authMetadata } from "@/lib/public-metadata"

export const metadata: Metadata = authMetadata.resetPassword

export default function ResetPasswordLayout({ children }: { children: ReactNode }) {
  return children
}
