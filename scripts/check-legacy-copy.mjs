import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))

// Public marketing surfaces that should already match the newsletter site.
// Legal pages owned by PR #28 and /sample-brief (parallel upgrade) are excluded
// so this guard does not fail on copy those PRs are rewriting.
const SCAN_PATHS = [
  "app/page.tsx",
  "app/faq",
  "app/pricing",
  "app/research",
  "app/the-tape-and-the-thesis",
  "app/auth",
  "app/checkout",
  "app/subscribed",
  "app/not-found.tsx",
  "components/newsletter",
  "components/white80/site-footer.tsx",
  "lib/public-metadata.ts",
  "lib/public-sitemap-paths.ts",
]

const SKIP_PREFIXES = [
  "app/sample-brief",
  "components/newsletter/sample-brief.tsx",
  "scripts/check-legacy-copy.mjs",
]

const SOURCE_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".md"])

const FORBIDDEN = [
  { name: "Polygon", pattern: /\bpolygon\b/i },
  { name: "Anthropic", pattern: /\banthropic\b/i },
  { name: "Options Flow", pattern: /options\s+flow/i },
  { name: "API key", pattern: /\bapi keys?\b/i },
]

const ALLOWED_API_KEY_PHRASES = [
  /no personal api keys? (?:are|is) (?:needed|required)/gi,
  /personal api keys?/gi,
]

function toPosix(path) {
  return path.split(sep).join("/")
}

function shouldSkip(relPath) {
  return SKIP_PREFIXES.some((prefix) => relPath === prefix || relPath.startsWith(prefix + "/"))
}

function collectFiles(absPath, files) {
  const relPath = toPosix(relative(root, absPath))
  if (shouldSkip(relPath)) return
  const stats = statSync(absPath)
  if (stats.isDirectory()) {
    for (const entry of readdirSync(absPath)) {
      collectFiles(join(absPath, entry), files)
    }
    return
  }
  const ext = absPath.slice(absPath.lastIndexOf("."))
  if (SOURCE_EXT.has(ext)) files.push(absPath)
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
}

function sanitize(source) {
  let text = stripComments(source)
  for (const allowed of ALLOWED_API_KEY_PHRASES) {
    text = text.replace(allowed, " ")
  }
  return text
}

const files = []
for (const scanPath of SCAN_PATHS) {
  collectFiles(join(root, scanPath), files)
}

const findings = []
for (const file of files) {
  const relPath = toPosix(relative(root, file))
  const sanitized = sanitize(readFileSync(file, "utf8"))
  for (const rule of FORBIDDEN) {
    if (rule.pattern.test(sanitized)) {
      findings.push(`${relPath}: forbidden legacy copy "${rule.name}"`)
    }
    rule.pattern.lastIndex = 0
  }
}

if (findings.length > 0) {
  console.error("Legacy copy guard failed:")
  for (const finding of findings) console.error(" - " + finding)
  process.exit(1)
}

console.log(`Legacy copy guard passed (${files.length} public files scanned).`)
