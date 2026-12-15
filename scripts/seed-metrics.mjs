import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

// Loads the two committed snapshots through the local ingest route.
// Refuses any host that is not loopback. Do not point this at production
// or at the hosted Supabase project.

const root = path.join(fileURLToPath(new URL(".", import.meta.url)), "..")
const base = process.env.WHITE80_METRICS_SEED_URL ?? "http://127.0.0.1:3000"
const secret = process.env.WHITE80_METRICS_INGEST_SECRET?.trim()

function localMetricsSeedAllowed(raw) {
  try {
    const url = new URL(raw)
    const host = url.hostname.toLowerCase()
    return url.protocol === "http:" && (host === "localhost" || host === "127.0.0.1" || host === "::1")
  } catch {
    return false
  }
}

if (!localMetricsSeedAllowed(base)) {
  console.error("Refusing to seed a non-local URL. Use http://127.0.0.1:3000")
  process.exit(1)
}
if (!secret || secret.length < 32) {
  console.error("Set WHITE80_METRICS_INGEST_SECRET to the local ingest secret (at least 32 characters).")
  process.exit(1)
}

const posts = [
  ["peg_board", "2026-12-14T13:52:00.000Z", "fixtures/metrics/peg_board_latest.json"],
  ["rocket_scout", "2026-11-29T22:02:21.000Z", "fixtures/metrics/rocket_scout_latest.json"],
]

for (const [metric, asOf, file] of posts) {
  const snapshot = JSON.parse(readFileSync(path.join(root, file), "utf8"))
  const response = await fetch(new URL("/api/internal/metrics", base), {
    method: "POST",
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ metric, asOf, snapshot }),
  })
  const body = await response.text()
  if (!response.ok) {
    console.error(`${metric} failed: ${response.status} ${body}`)
    process.exit(1)
  }
  console.log(`${metric} ${response.status} ${body}`)
}
