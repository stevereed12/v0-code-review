import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { gridAccess, isGridPageEnabled, resendAudienceEnabled } from "../lib/grid-flag"
import { summarizeGridDemand } from "../lib/grid-report"
import {
  GRID_CONSENT_TEXT,
  GRID_CONSENT_VERSION,
  GRID_ROBOTS_HEADER,
  GRID_ROBOTS_META,
  GRID_VISITOR_MAX_AGE,
  emptyUtm,
  encodeUtmCookie,
  readUtmCookie,
  rememberUtm,
  sameOriginPost,
} from "../lib/grid-shared"
import {
  createMemoryRateLimiter,
  handleGridEvent,
  handleGridWaitlist,
  saltedHash,
  type GridEventInsert,
  type GridHandlerDeps,
  type GridSignupInsert,
  type GridStore,
} from "../lib/grid-waitlist"

const root = process.cwd()
const read = (path: string) => readFileSync(join(root, path), "utf8")

const CONFIRMS = [
  '[CONFIRM with Steven: "keep that price while subscribed" wording, and the number of founding spots, if any]',
  "[CONFIRM: privacy policy link]",
  "[CONFIRM: describe Steven's human review accurately before launch]",
  "[CONFIRM exact list]",
  "[CONFIRM: mailing address]",
  "[CONFIRM: privacy and terms links]",
  "[CONFIRM exact list before any publication]",
]

function memoryStore() {
  const signups: GridSignupInsert[] = []
  const events: GridEventInsert[] = []
  const reserved = new Map<string, { reserved_at: string; would_pay: string | null; tickers: string | null }>()
  const store: GridStore = {
    async insertSignup(row) {
      if (signups.some((item) => item.email === row.email)) return "exists"
      signups.push(row)
      return "inserted"
    },
    async reserve(email, patch) {
      if (!signups.some((item) => item.email === email)) return "missing"
      const prev = reserved.get(email)
      reserved.set(email, {
        reserved_at: prev?.reserved_at ?? patch.reserved_at,
        would_pay: patch.would_pay ?? prev?.would_pay ?? null,
        tickers: patch.tickers ?? prev?.tickers ?? null,
      })
      return "updated"
    },
    async insertEvent(event) {
      events.push(event)
    },
  }
  return { store, signups, events, reserved }
}

function deps(store: GridStore, extra: Partial<GridHandlerDeps> = {}): GridHandlerDeps {
  return {
    enabled: true,
    salt: "test-salt",
    now: 1_700_000_000_000,
    limiter: createMemoryRateLimiter(5, 60 * 60 * 1000),
    store,
    ...extra,
  }
}

const visitorId = "12345678-1234-4abc-8def-123456789abc"

function context(raw: unknown, extra: Partial<{ ip: string; userAgent: string }> = {}) {
  return {
    raw: typeof raw === "string" ? raw : JSON.stringify(raw),
    ip: extra.ip ?? "198.51.100.10",
    userAgent: extra.userAgent ?? "TestAgent/1.0",
    visitorId,
    referrerHost: "x.com",
  }
}

const signupBody = {
  kind: "signup",
  email: "Ada@Example.com",
  company: "",
  consent: true,
  utm_source: "x",
  utm_medium: "organic",
  utm_campaign: "gc_test1",
  utm_content: "d1",
  ref: "post",
}

test("flag off denies the page, the sample, and both APIs", () => {
  assert.equal(isGridPageEnabled({}), false)
  assert.equal(isGridPageEnabled({ GRID_PAGE_ENABLED: "" }), false)
  assert.equal(isGridPageEnabled({ GRID_PAGE_ENABLED: "false" }), false)
  assert.equal(isGridPageEnabled({ GRID_PAGE_ENABLED: "0" }), false)
  assert.equal(isGridPageEnabled({ GRID_PAGE_ENABLED: " TRUE " }), true)
  assert.equal(isGridPageEnabled({ GRID_PAGE_ENABLED: "1" }), true)
  for (const path of ["/grid", "/grid/sample", "/api/grid-waitlist", "/api/grid-event"]) {
    assert.equal(gridAccess(path, {}), "deny", path)
    assert.equal(gridAccess(path, { GRID_PAGE_ENABLED: "true" }), "allow", path)
  }
  assert.equal(gridAccess("/", {}), "ignore")
  assert.equal(gridAccess("/gridlock", {}), "ignore")
  assert.equal(gridAccess("/api/grid-waitlist/extra", {}), "ignore")
})

test("disabled waitlist and event routes answer 404 and store nothing", async () => {
  const bucket = memoryStore()
  const off = deps(bucket.store, { enabled: false })
  const waitlist = await handleGridWaitlist(context(signupBody), off)
  const view = await handleGridEvent(context({ event: "grid_view", utm_source: "x" }), off)
  assert.equal(waitlist.status, 404)
  assert.equal(view.status, 404)
  assert.equal(bucket.signups.length, 0)
  assert.equal(bucket.events.length, 0)
})

test("noindex meta and X-Robots-Tag are wired for /grid and not for the sitemap or robots.txt", () => {
  assert.equal(GRID_ROBOTS_META, "noindex,nofollow,noarchive")
  assert.equal(GRID_ROBOTS_HEADER, "noindex, nofollow, noarchive")
  assert.equal(GRID_VISITOR_MAX_AGE, 2592000)
  const layout = read("app/grid/layout.tsx")
  const middleware = read("middleware.ts")
  assert.ok(layout.includes('content="noindex,nofollow,noarchive"'))
  assert.ok(layout.includes("GRID_ROBOTS_META"))
  assert.ok(!layout.includes("canonical"))
  assert.ok(!layout.includes("openGraph"))
  assert.ok(middleware.includes("X-Robots-Tag"))
  assert.ok(middleware.includes("GRID_ROBOTS_HEADER"))
  assert.ok(!read("app/sitemap.ts").includes("/grid"))
  assert.ok(!read("app/robots.ts").includes("/grid"))
  for (const path of [
    "components/white80/site-footer.tsx",
    "components/white80/page-header.tsx",
    "components/white80/mobile-menu.tsx",
    "components/newsletter/site-header.tsx",
    "app/page.tsx",
    "lib/welcome-email.ts",
    "lib/newsletter.ts",
    "lib/growth.ts",
  ]) {
    assert.ok(!read(path).includes("/grid"), path)
  }
})

test("/grid is not linked from the rest of the site", () => {
  const allow = [
    "app/grid/",
    "app/api/grid-waitlist/",
    "app/api/grid-event/",
    "components/grid/",
    "lib/grid-",
    "middleware.ts",
    "tests/grid-waitlist.test.ts",
    "supabase/migrations/202612100001_grid_waitlist.sql",
    "scripts/grid-demand-report.sql",
    "scripts/test-grid.mjs",
  ]
  const link = /href\s*[:=]\s*["'`]\/grid(?:\/|["'`?#])/
  const found: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === ".next" || name === ".git" || name.startsWith(".white80-test-")) continue
      const path = join(dir, name)
      if (statSync(path).isDirectory()) {
        walk(path)
        continue
      }
      if (!/\.(tsx?|jsx?|mjs|html|md|sql)$/.test(name)) continue
      const rel = path.slice(root.length + 1)
      if (allow.some((prefix) => rel === prefix || rel.startsWith(prefix))) continue
      if (link.test(readFileSync(path, "utf8"))) found.push(rel)
    }
  }
  walk(root)
  assert.deepEqual(found, [])
  assert.ok(read("app/grid/sample/page.tsx").includes('href="/grid"'))
  assert.ok(read("app/grid/page.tsx").includes('href="/grid/sample"'))
})

test("honeypot returns 200 and stores nothing", async () => {
  const bucket = memoryStore()
  const result = await handleGridWaitlist(context({ ...signupBody, company: "Acme Holdings" }), deps(bucket.store))
  assert.equal(result.status, 200)
  assert.equal(bucket.signups.length, 0)
  assert.equal(bucket.events.length, 0)
})

test("malformed emails are rejected", async () => {
  const bucket = memoryStore()
  const settings = deps(bucket.store, { limiter: createMemoryRateLimiter(20, 60 * 60 * 1000) })
  for (const email of ["", "not-an-email", "a@b", "a @b.com", "foo@", "@bar.com", "a@b."]) {
    const result = await handleGridWaitlist(context({ ...signupBody, email }), settings)
    assert.equal(result.status, 400, email)
  }
  const missingConsent = await handleGridWaitlist(context({ ...signupBody, consent: false }), settings)
  assert.equal(missingConsent.status, 400)
  assert.equal(bucket.signups.length, 0)
})

test("signup is deduped, lowercased, and reserve updates the same row", async () => {
  const bucket = memoryStore()
  const settings = deps(bucket.store)
  const first = await handleGridWaitlist(context(signupBody), settings)
  const second = await handleGridWaitlist(context({ ...signupBody, email: "ada@example.com" }), settings)
  assert.equal(first.status, 200)
  assert.equal(second.status, 200)
  assert.equal(bucket.signups.length, 1)
  assert.equal(bucket.signups[0].email, "ada@example.com")
  assert.equal(bucket.signups[0].consent, true)
  assert.equal(bucket.signups[0].consent_text, GRID_CONSENT_TEXT)
  assert.equal(bucket.signups[0].consent_text_version, GRID_CONSENT_VERSION)
  assert.equal(bucket.signups[0].utm_source, "x")
  assert.equal(bucket.signups[0].utm_content, "d1")
  assert.equal(bucket.signups[0].ref, "post")
  assert.notEqual(bucket.signups[0].ip_hash, "198.51.100.10")
  assert.match(bucket.signups[0].ip_hash, /^[a-f0-9]{64}$/)
  assert.equal(bucket.signups[0].ip_hash, saltedHash("198.51.100.10", "test-salt"))
  assert.doesNotMatch(bucket.signups[0].user_agent_hash, /TestAgent/)
  assert.equal(bucket.events.filter((event) => event.event === "grid_signup").length, 1)
  assert.notEqual(bucket.events[0].email_hash, "ada@example.com")

  const reserved = await handleGridWaitlist(
    context({ ...signupBody, email: "ada@example.com", kind: "reserve", would_pay: "Up to $19", tickers: "GEV, VST" }),
    settings,
  )
  assert.equal(reserved.status, 200)
  assert.equal(bucket.signups.length, 1)
  const row = bucket.reserved.get("ada@example.com")
  assert.ok(row)
  assert.equal(row.would_pay, "Up to $19")
  assert.equal(row.tickers, "GEV, VST")
  assert.equal(bucket.events.filter((event) => event.event === "grid_reserve").length, 1)
  assert.equal(bucket.events.find((event) => event.event === "grid_reserve")?.would_pay, "Up to $19")
})

test("a sixth request from the same IP in an hour is rate limited", async () => {
  const bucket = memoryStore()
  const settings = deps(bucket.store)
  for (let i = 0; i < 5; i++) {
    const result = await handleGridWaitlist(context({ ...signupBody, email: "not-an-email" }), settings)
    assert.equal(result.status, 400)
  }
  const blocked = await handleGridWaitlist(context(signupBody), settings)
  assert.equal(blocked.status, 429)
  assert.equal(blocked.headers?.["Retry-After"], "3600")
  assert.equal(bucket.signups.length, 0)
})

test("UTM params survive a reload and are sent with the signup", async () => {
  const first = rememberUtm(
    { utm_source: "x", utm_medium: "organic", utm_campaign: "gc_test1", utm_content: "d1", ref: "post" },
    emptyUtm(),
  )
  const reloaded = rememberUtm(emptyUtm(), first)
  assert.deepEqual(reloaded, first)
  const encoded = encodeUtmCookie(first)
  assert.match(encoded, /^[A-Za-z0-9_-]+$/)
  assert.deepEqual(readUtmCookie(encoded), first)
  const bucket = memoryStore()
  const result = await handleGridWaitlist(
    context({
      kind: "signup",
      email: "reader@example.com",
      company: "",
      consent: true,
      ...reloaded,
    }),
    deps(bucket.store),
  )
  assert.equal(result.status, 200)
  assert.equal(bucket.signups[0].utm_source, "x")
  assert.equal(bucket.signups[0].utm_medium, "organic")
  assert.equal(bucket.signups[0].utm_campaign, "gc_test1")
  assert.equal(bucket.signups[0].utm_content, "d1")
  assert.equal(bucket.signups[0].ref, "post")
})

test("grid_view is recorded once and signup beacons are not double-counted", async () => {
  const bucket = memoryStore()
  const settings = deps(bucket.store)
  const view = await handleGridEvent(
    context({ event: "grid_view", path: "/grid", utm_source: "reddit", utm_content: "d1" }),
    settings,
  )
  const beacon = await handleGridEvent(context({ event: "grid_signup", utm_source: "reddit" }), settings)
  assert.equal(view.status, 200)
  assert.equal(beacon.status, 200)
  assert.equal(bucket.events.length, 1)
  assert.equal(bucket.events[0].event, "grid_view")
  assert.equal(bucket.events[0].utm_source, "reddit")
  assert.equal(bucket.events[0].visitor_id, visitorId)
  assert.equal(bucket.events[0].referrer_host, "x.com")
})

test("demand report counts unique visitors, signups, reservations, and rates", () => {
  const report = summarizeGridDemand({
    views: [
      { visitorId: "a", utmSource: "x", utmContent: "d1" },
      { visitorId: "a", utmSource: "x", utmContent: "d1" },
      { visitorId: "b", utmSource: "x", utmContent: "d1" },
      { visitorId: "a", utmSource: "reddit", utmContent: "d2" },
      { visitorId: null, utmSource: "x", utmContent: "d1" },
    ],
    signups: [
      { utmSource: "x", utmContent: "d1", reserved: true, wouldPay: "Up to $19" },
      { utmSource: "x", utmContent: "d1", reserved: false, wouldPay: "" },
      { utmSource: "reddit", utmContent: "d2", reserved: true, wouldPay: "$40+" },
    ],
  })
  assert.deepEqual(report.bySource, [
    { utmSource: "reddit", utmContent: "d2", uniqueVisitors: 1, signups: 1, reservations: 1, signupRate: 1, reservationRate: 1 },
    { utmSource: "x", utmContent: "d1", uniqueVisitors: 2, signups: 2, reservations: 1, signupRate: 1, reservationRate: 0.5 },
  ])
  assert.deepEqual(report.totals, {
    uniqueVisitors: 2,
    signups: 3,
    reservations: 2,
    signupRate: 1.5,
    reservationRate: 0.6667,
  })
  assert.deepEqual(report.wouldPay, [
    { wouldPay: "(unset)", signups: 1 },
    { wouldPay: "$40+", signups: 1 },
    { wouldPay: "Up to $19", signups: 1 },
  ])
})

test("storage is refused without a hash salt, and Resend stays off by default", async () => {
  const bucket = memoryStore()
  const result = await handleGridWaitlist(context(signupBody), deps(bucket.store, { salt: "" }))
  assert.equal(result.status, 503)
  assert.equal(bucket.signups.length, 0)
  assert.equal(resendAudienceEnabled({}), false)
  assert.equal(resendAudienceEnabled({ GRID_RESEND_AUDIENCE_ENABLED: "false", GRID_RESEND_AUDIENCE_ID: "aud", RESEND_API_KEY: "re" }), false)
  assert.equal(resendAudienceEnabled({ GRID_RESEND_AUDIENCE_ENABLED: "true", RESEND_API_KEY: "re" }), false)
  assert.equal(resendAudienceEnabled({ GRID_RESEND_AUDIENCE_ENABLED: "true", GRID_RESEND_AUDIENCE_ID: "aud", RESEND_API_KEY: "re" }), true)
  let calls = 0
  const withContact = memoryStore()
  const added = await handleGridWaitlist(context(signupBody), deps(withContact.store, {
    addContact: async () => {
      calls += 1
    },
  }))
  const again = await handleGridWaitlist(context(signupBody), deps(withContact.store, {
    addContact: async () => {
      calls += 1
    },
  }))
  assert.equal(added.status, 200)
  assert.equal(again.status, 200)
  assert.equal(calls, 1)
  const throwing = memoryStore()
  const stillOk = await handleGridWaitlist(context({ ...signupBody, email: "other@example.com" }), deps(throwing.store, {
    addContact: async () => {
      throw new Error("audience down")
    },
  }))
  assert.equal(stillOk.status, 200)
  assert.equal(throwing.signups.length, 1)
})

test("cross-site posts are rejected and the migration is present but not wired into the app", () => {
  const headers = (map: Record<string, string>) => ({ get: (name: string) => map[name.toLowerCase()] ?? null })
  assert.equal(sameOriginPost({ headers: headers({}) }), true)
  assert.equal(sameOriginPost({ headers: headers({ origin: "https://evil.example", host: "www.white80.io" }) }), false)
  assert.equal(sameOriginPost({ headers: headers({ origin: "https://www.white80.io", host: "www.white80.io", "sec-fetch-site": "same-origin" }) }), true)
  assert.equal(sameOriginPost({ headers: headers({ "sec-fetch-site": "cross-site" }) }), false)
  const migration = read("supabase/migrations/202612100001_grid_waitlist.sql")
  assert.ok(migration.includes("create table if not exists public.grid_waitlist"))
  assert.ok(migration.includes("create table if not exists public.grid_events"))
  assert.ok(migration.includes("unique (email)"))
  assert.ok(migration.includes("email = lower(email)"))
  assert.ok(migration.includes("grid_demand_summary"))
  assert.ok(migration.includes("NOT APPLIED"))
  assert.ok(read("scripts/grid-demand-report.sql").includes("grid_demand_by_source"))
  for (const path of ["app/api/grid-waitlist/route.ts", "app/api/grid-event/route.ts", "app/grid/page.tsx", "app/grid/sample/page.tsx"]) {
    assert.ok(read(path).includes("isGridPageEnabled"), path)
  }
  const sample = read("lib/grid-sample-html.ts")
  assert.ok(!sample.toLowerCase().includes("<script"))
  assert.ok(sample.includes("[CONFIRM exact list before any publication]"))
  assert.ok(sample.includes("[CONFIRM: mailing address]"))
})

test("every [CONFIRM] placeholder is still in the copy", () => {
  const copy = [
    read("app/grid/page.tsx"),
    read("components/grid/waitlist-form.tsx"),
    read("lib/grid-shared.ts"),
    read("lib/grid-sample-html.ts"),
  ].join("\n")
  for (const item of CONFIRMS) assert.ok(copy.includes(item), item)
  assert.ok(GRID_CONSENT_TEXT.includes("[CONFIRM: privacy policy link]"))
  assert.ok(copy.includes(GRID_CONSENT_VERSION))
  for (const path of ["app/grid/page.tsx", "app/grid/sample/page.tsx", "components/grid/waitlist-form.tsx", "app/api/grid-waitlist/route.ts", "app/api/grid-event/route.ts"]) {
    const text = read(path).toLowerCase()
    assert.equal(text.includes("stripe"), false, path)
    assert.equal(text.includes("gtag"), false, path)
    assert.equal(text.includes("googletagmanager"), false, path)
  }
})
