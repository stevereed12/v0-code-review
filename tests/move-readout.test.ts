import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { formatPercentMove, MOVE_FLAT_ABS, movePalette, readMove, verdictPalette } from "../lib/move-readout"

function channel(hex: string, shift: number): number {
  const raw = parseInt(hex.slice(1), 16) >> shift & 255
  const c = raw / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function contrast(foreground: string, background: string): number {
  const lum = (hex: string) => 0.2126 * channel(hex, 16) + 0.7152 * channel(hex, 8) + 0.0722 * channel(hex, 0)
  const [hi, lo] = [lum(foreground), lum(background)].sort((a, b) => b - a)
  return (hi + 0.05) / (lo + 0.05)
}

test("positive moves keep a plus sign and an up arrow", () => {
  for (const value of [0.006, 0.5, 1, 12.345]) {
    const move = readMove(value)
    assert.equal(move.direction, "up")
    assert.equal(move.sign, "+")
    assert.equal(move.arrow, "▲")
    assert.equal(move.palette, movePalette.up)
  }
  assert.equal(formatPercentMove(1.2), "▲ +1.20%")
  assert.equal(formatPercentMove(0.0051), "▲ +0.01%")
})

test("negative moves keep a minus sign and a down arrow", () => {
  for (const value of [-0.006, -0.5, -4.25]) {
    const move = readMove(value)
    assert.equal(move.direction, "down")
    assert.equal(move.sign, "\u2212")
    assert.equal(move.arrow, "▼")
    assert.equal(move.palette, movePalette.down)
  }
  assert.equal(formatPercentMove(-0.42), "▼ \u22120.42%")
})

test("zero and values inside ±0.005 are flat, without a sign or arrow", () => {
  assert.equal(MOVE_FLAT_ABS, 0.005)
  for (const value of [0, 0.005, -0.005, 0.004, -0.0049]) {
    const move = readMove(value)
    assert.equal(move.direction, "flat", String(value))
    assert.equal(move.sign, "")
    assert.equal(move.arrow, "")
    assert.equal(move.palette, movePalette.flat)
  }
  assert.equal(formatPercentMove(0), "0.00%")
  assert.equal(formatPercentMove(0.005), "0.01%")
  assert.equal(formatPercentMove(-0.004), "0.00%")
})

test("null, non-finite, and missing moves are unavailable", () => {
  for (const value of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const move = readMove(value)
    assert.equal(move.direction, "unavailable")
    assert.equal(move.sign, "")
    assert.equal(move.arrow, "")
    assert.equal(move.palette, movePalette.unavailable)
    assert.equal(formatPercentMove(value), "—")
  }
})

test("light colors are the specified AA palette and dark colors clear AA on the dashboard", () => {
  assert.deepEqual(movePalette.up, { light: "#15803d", dark: "#4ade80" })
  assert.deepEqual(movePalette.down, { light: "#b91c1c", dark: "#f87171" })
  assert.deepEqual(movePalette.flat, { light: "#4b5563", dark: "#9ca3af" })
  assert.deepEqual(movePalette.unavailable, movePalette.flat)
  assert.deepEqual(verdictPalette["Risk-on"], movePalette.up)
  assert.deepEqual(verdictPalette["Risk-off"], movePalette.down)
  assert.deepEqual(verdictPalette.Mixed, { light: "#b45309", dark: "#f59e0b" })

  const inks = [movePalette.up, movePalette.down, movePalette.flat, verdictPalette.Mixed]
  for (const ink of inks) {
    assert.ok(contrast(ink.light, "#ffffff") >= 4.5, ink.light)
    assert.ok(contrast(ink.dark, "#0a0a0a") >= 4.5, ink.dark)
    assert.ok(contrast(ink.dark, "#141411") >= 4.5, ink.dark + " on card")
  }
})

test("theme variables match the helper palette", () => {
  const css = readFileSync("app/globals.css", "utf8")
  const block = (selector: string) => {
    const start = css.indexOf(selector)
    assert.ok(start >= 0, selector)
    return css.slice(start, css.indexOf("}", start))
  }
  const root = block(":root {")
  const landing = block(".landing {")
  assert.match(root, /--move-up:\s*#4ade80/)
  assert.match(root, /--move-down:\s*#f87171/)
  assert.match(root, /--move-flat:\s*#9ca3af/)
  assert.match(root, /--verdict-mixed:\s*#f59e0b/)
  assert.match(landing, /--move-up:\s*#15803d/)
  assert.match(landing, /--move-down:\s*#b91c1c/)
  assert.match(landing, /--move-flat:\s*#4b5563/)
  assert.match(landing, /--verdict-mixed:\s*#b45309/)
})
