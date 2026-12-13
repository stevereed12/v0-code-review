import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

const read = (path: string) => readFileSync(path, "utf8")

test("public legal pages use the current site shell and name the newsletter data flows", () => {
  const pages = [
    "app/privacy/page.tsx",
    "app/terms/page.tsx",
    "app/disclaimer/page.tsx",
    "app/contact/page.tsx",
    "app/changelog/page.tsx",
  ]
  for (const page of pages) {
    const source = read(page)
    assert.match(source, /PublicShell/)
    assert.doesNotMatch(source, /PageHeader|MobileMenu|Scanner|Options Flow/)
  }

  const privacy = read("app/privacy/page.tsx")
  const terms = read("app/terms/page.tsx")
  const disclaimer = read("app/disclaimer/page.tsx")
  for (const source of [privacy, terms, disclaimer]) {
    assert.match(source, /ConfirmMark>effective date/)
    assert.doesNotMatch(source, /Polygon\.io|Anthropic API/)
    assert.doesNotMatch(source, /\d+ [A-Z][a-z]+ (Street|Avenue|Road|Blvd|Drive)/)
  }

  assert.match(privacy, /Stripe/)
  assert.match(privacy, /Resend/)
  assert.match(privacy, /Supabase/)
  assert.match(privacy, /Vercel Web Analytics/)
  assert.match(privacy, /suppression/)
  assert.match(privacy, /contact form/i)
  assert.match(terms, /NEWSLETTER\.trialDays/)
  assert.match(terms, /does not cancel the\s+membership/i)
  assert.match(disclaimer, /not investment advice/i)
  assert.match(disclaimer, /Steven Reed/)
  assert.match(disclaimer, /can be delayed, incomplete/)
  assert.match(disclaimer, /Past performance/)
  assert.match(disclaimer, /may buy, sell, or hold/)

  const footer = read("components/white80/site-footer.tsx")
  assert.match(footer, /href: "\/disclaimer"/)
  assert.match(footer, /href="\/disclaimer"/)
  assert.match(footer, /WHITE80_POSTAL_ADDRESS/)
  assert.match(read("lib/public-sitemap-paths.ts"), /"\/disclaimer"/)
  assert.match(read("app/sitemap.ts"), /publicSitemapPaths/)
})
