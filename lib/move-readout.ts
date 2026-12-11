/** Direction, sign, arrow, and AA colors for a numeric market move. */

export const MOVE_FLAT_ABS = 0.005

export type MoveDirection = "up" | "down" | "flat" | "unavailable"

/** Light hex values are for white. Dark hex values are for the dashboard (#0a0a0a / #141411). */
export type MovePalette = { light: string; dark: string }

export const movePalette: Record<MoveDirection, MovePalette> = {
  up: { light: "#15803d", dark: "#4ade80" },
  down: { light: "#b91c1c", dark: "#f87171" },
  flat: { light: "#4b5563", dark: "#9ca3af" },
  unavailable: { light: "#4b5563", dark: "#9ca3af" },
}

export const verdictPalette = {
  "Risk-on": movePalette.up,
  "Risk-off": movePalette.down,
  Mixed: { light: "#b45309", dark: "#f59e0b" },
} as const

const MINUS = "\u2212"

export type MoveReadout = {
  direction: MoveDirection
  /** "+" or U+2212. Empty when the move is flat or unavailable. */
  sign: "+" | "−" | ""
  /** Filled triangle. Empty when the move is flat or unavailable. */
  arrow: "▲" | "▼" | ""
  palette: MovePalette
}

export function readMove(value: number | null | undefined): MoveReadout {
  if (value == null || !Number.isFinite(value)) {
    return { direction: "unavailable", sign: "", arrow: "", palette: movePalette.unavailable }
  }
  if (Math.abs(value) <= MOVE_FLAT_ABS) {
    return { direction: "flat", sign: "", arrow: "", palette: movePalette.flat }
  }
  if (value > 0) return { direction: "up", sign: "+", arrow: "▲", palette: movePalette.up }
  return { direction: "down", sign: MINUS, arrow: "▼", palette: movePalette.down }
}

/** CSS color variable for the active theme (dark dashboard by default, light inside .landing). */
export function moveInkVar(direction: MoveDirection): string {
  if (direction === "up") return "var(--move-up)"
  if (direction === "down") return "var(--move-down)"
  return "var(--move-flat)"
}

export function verdictBorderVar(stance: keyof typeof verdictPalette): string {
  if (stance === "Risk-on") return "var(--move-up)"
  if (stance === "Risk-off") return "var(--move-down)"
  return "var(--verdict-mixed)"
}

const percentMagnitude = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Signed percent with an arrow. Flat values keep digits and drop the sign and arrow. */
export function formatPercentMove(value: number | null | undefined): string {
  const move = readMove(value)
  if (move.direction === "unavailable" || value == null || !Number.isFinite(value)) return "—"
  const magnitude = percentMagnitude.format(Math.abs(value)) + "%"
  if (move.direction === "flat") return magnitude
  return `${move.arrow} ${move.sign}${magnitude}`
}
