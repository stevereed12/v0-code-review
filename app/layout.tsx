import type { Metadata, Viewport } from 'next'
import { Bebas_Neue, DM_Mono, DM_Sans } from 'next/font/google'
import { GrowthAnalytics } from '@/components/newsletter/growth-analytics'
import { SITE_ORIGIN } from '@/lib/growth'
import { HOME_DESCRIPTION, HOME_TITLE } from '@/lib/public-metadata'
import { SessionNavigation } from '@/components/newsletter/visitor'
import './globals.css'

const bebasNeue = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bebas",
  display: "swap",
})

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
})

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  userScalable: true,
  themeColor: "#0A0A0A",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${bebasNeue.variable} ${dmMono.variable} ${dmSans.variable} bg-background`}>
      <body className="font-sans antialiased bg-background text-foreground">
        <SessionNavigation>{children}</SessionNavigation>
        <GrowthAnalytics />
      </body>
    </html>
  )
}
