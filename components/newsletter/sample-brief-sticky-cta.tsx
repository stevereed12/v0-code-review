"use client"

import { useEffect, useState } from "react"

export function SampleBriefStickyCta({
  href,
  label,
  priceLine,
}: {
  href: string
  label: string
  priceLine: string
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const heroCta = document.getElementById("sample-brief-hero-cta")
    if (!heroCta) return
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(!entry.isIntersecting),
      { threshold: 0 },
    )
    observer.observe(heroCta)
    return () => observer.disconnect()
  }, [])

  if (!visible) return null

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
      <a
        className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground"
        href={href}
        data-placement="sample-brief"
      >
        {label}
      </a>
      <p className="mt-1.5 text-center text-[11px] leading-snug text-muted-foreground">{priceLine}</p>
    </div>
  )
}
