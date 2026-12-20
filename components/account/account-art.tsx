// Decorative contour lines. No quotes or portfolio performance are represented.
const rows = Array.from({ length: 36 }, (_, i) => {
  const t = i / 35
  const path = Array.from({ length: 77 }, (_, j) => {
    const x = j * 8
    const y = 199 + t * 141
      - 167 * Math.exp(-(((x - 420 + t * 72) / 98) ** 2)) * (1 - 0.4 * t)
      - 88 * Math.exp(-(((x - 215 - t * 65) / 92) ** 2)) * (0.36 + 0.8 * t)
      - 94 * Math.exp(-(((x - 572 + t * 40) / 52) ** 2)) * (0.48 + 0.6 * t)
      + 14 * Math.sin(x / 66 + t * 5.5) + 8 * Math.cos(x / 35 + t * 3.2)
    return (j ? "L" : "M") + x + " " + Math.round(y)
  })
  return { d: path.join(""), opacity: 0.94 - 0.65 * t }
})

export function AccountArt() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[54%] overflow-hidden opacity-60 [mask-image:linear-gradient(to_right,transparent,#000_70%)] sm:opacity-25 md:opacity-40 xl:opacity-100">
      <svg viewBox="0 0 600 285" preserveAspectRatio="none" fill="none" className="absolute -right-[20%] top-0 h-24 w-full text-[#c8ff00]/55 [mask-image:linear-gradient(to_bottom,#000_45%,transparent)] sm:-right-[10%] sm:h-full sm:[mask-image:none] lg:text-[#c8ff00]/75 xl:right-0">
        <defs>
          <pattern id="account-grid" width="26" height="26" patternUnits="userSpaceOnUse">
            <path d="M26 0H0V26" stroke="#cad398" strokeOpacity=".1" />
          </pattern>
        </defs>
        <path fill="url(#account-grid)" d="M0 0h600v285H0z" />
        {rows.map((row, index) => <path key={index} {...row} stroke="currentColor" vectorEffect="non-scaling-stroke" />)}
      </svg>
    </div>
  )
}
