import type { Metadata, Viewport } from "next"
import { GRID_ROBOTS_META } from "@/lib/grid-shared"
import "./grid.css"

export const dynamic = "force-dynamic"
export const revalidate = 0

export const metadata: Metadata = {
  robots: GRID_ROBOTS_META,
}

export const viewport: Viewport = {
  themeColor: "#f4f0e6",
  width: "device-width",
  initialScale: 1,
}

export default function GridLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid-root">
      <meta name="robots" content="noindex,nofollow,noarchive" />
      <meta name="googlebot" content="noindex,nofollow" />
      {children}
    </div>
  )
}
