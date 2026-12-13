import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { SITE_ORIGIN } from "../lib/growth"
import { postalAddressFromEnv } from "../lib/postal-address"
import { authMetadata, changelogMetadata, contactMetadata, disclaimerMetadata, faqMetadata, homeMetadata, privacyMetadata, termsMetadata } from "../lib/public-metadata"
import { publicSitemapPaths } from "../lib/public-sitemap-paths"

const pages = [
  homeMetadata,
  privacyMetadata,
  termsMetadata,
  disclaimerMetadata,
  contactMetadata,
  faqMetadata,
  changelogMetadata,
  ...Object.values(authMetadata),
]

test("public pages have their own titles, descriptions, and white80.io canonical URLs", () => {
  const titles = pages.map((page) => page.title)
  assert.equal(new Set(titles).size, titles.length)
  for (const page of pages) {
    if (page !== homeMetadata) assert.notEqual(page.title, homeMetadata.title)
    assert.ok(page.description.length > 20)
    assert.equal(page.alternates.canonical, page.openGraph.url)
    assert.match(page.alternates.canonical, /^https:\/\/www\.white80\.io\/?/)
    assert.equal(page.openGraph.title, page.title)
    assert.equal(page.openGraph.description, page.description)
    assert.equal(page.openGraph.siteName, "White 80")
    assert.equal(page.openGraph.images[0].url, "/opengraph-image")
    assert.equal(page.openGraph.images[0].width, 1200)
    assert.equal(page.openGraph.images[0].height, 630)
    assert.equal(page.twitter.card, "summary_large_image")
    assert.equal(page.twitter.title, page.title)
    assert.equal(page.twitter.description, page.description)
    assert.equal(page.twitter.site, "@whiteeightyy")
    assert.deepEqual(page.twitter.images, ["/opengraph-image"])
    assert.equal("robots" in page, false)
  }
  assert.equal(homeMetadata.alternates.canonical, SITE_ORIGIN + "/")
  assert.equal(faqMetadata.alternates.canonical, SITE_ORIGIN + "/faq")
  assert.equal(authMetadata.login.alternates.canonical, SITE_ORIGIN + "/auth/login")
  assert.notEqual(privacyMetadata.title, homeMetadata.title)
  assert.notEqual(termsMetadata.description, homeMetadata.description)
})

test("sitemap includes the FAQ and stays on the public origin", () => {
  assert.ok(publicSitemapPaths.includes("/faq"))
  assert.ok(publicSitemapPaths.includes("/"))
  assert.ok(publicSitemapPaths.includes("/research"))
  assert.equal(new Set(publicSitemapPaths).size, publicSitemapPaths.length)
  const sitemap = readFileSync("app/sitemap.ts", "utf8")
  assert.match(sitemap, /publicSitemapPaths/)
  assert.match(sitemap, /SITE_ORIGIN/)
  for (const path of publicSitemapPaths) {
    assert.match(SITE_ORIGIN + path, /^https:\/\/www\.white80\.io\//)
  }
})

test("viewport does not cap pinch zoom", () => {
  const layout = readFileSync("app/layout.tsx", "utf8")
  assert.match(layout, /userScalable:\s*true/)
  assert.doesNotMatch(layout, /maximumScale/)
  assert.doesNotMatch(layout, /maximum-scale/)
  assert.doesNotMatch(layout, /userScalable:\s*false/)
})

test("postal address renders only from a non-empty environment value", () => {
  assert.equal(postalAddressFromEnv(undefined), null)
  assert.equal(postalAddressFromEnv(null), null)
  assert.equal(postalAddressFromEnv(""), null)
  assert.equal(postalAddressFromEnv("   "), null)
  assert.equal(postalAddressFromEnv("  PO Box 80, Suite 1  "), "PO Box 80, Suite 1")
  const footer = readFileSync("components/white80/site-footer.tsx", "utf8")
  assert.match(footer, /postalAddressFromEnv\(process\.env\.WHITE80_POSTAL_ADDRESS\)/)
  assert.doesNotMatch(footer, /set WHITE80_POSTAL_ADDRESS/)
  assert.doesNotMatch(footer, /\d+ [A-Z][a-z]+ (Street|Avenue|Road|Blvd)/)
})
