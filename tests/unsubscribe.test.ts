import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import {
  bearerAuthorized,
  handleUnsubscribe,
  listSuppressions,
  optOutSubscriberEmail,
  unsubscribeToken,
  verifyUnsubscribeToken,
  type UnsubscribeDeps,
} from "../lib/unsubscribe"

const VECTOR_SECRET = "0123456789abcdef0123456789abcdef"
const VECTOR_TOKEN = "v1.c3Vic2NyaWJlckBleGFtcGxlLmNvbQ.zkIF5fRLjmVBUtWFL3LIDrz7-4ETBVLTD8zqLm-pE5o"

test("unsubscribe token round-trips and matches the published test vector", () => {
  assert.equal(unsubscribeToken("subscriber@example.com", VECTOR_SECRET), VECTOR_TOKEN)
  assert.equal(verifyUnsubscribeToken(VECTOR_TOKEN, VECTOR_SECRET), "subscriber@example.com")
  assert.equal(verifyUnsubscribeToken(unsubscribeToken(" Member@Example.com ", VECTOR_SECRET), VECTOR_SECRET), "member@example.com")
  assert.equal(verifyUnsubscribeToken(VECTOR_TOKEN, VECTOR_SECRET + "nope"), null)
  const [version, emailPart, mac] = VECTOR_TOKEN.split(".")
  const flipped = `${version}.${emailPart}.${mac[0] === "z" ? "y" : "z"}${mac.slice(1)}`
  assert.equal(verifyUnsubscribeToken(flipped, VECTOR_SECRET), null)
  assert.equal(verifyUnsubscribeToken("v1.not-an-email.abcd", VECTOR_SECRET), null)
  assert.equal(verifyUnsubscribeToken("", VECTOR_SECRET), null)
})

function memory(secret = VECTOR_SECRET) {
  const emails = new Set<string>()
  const patches: Array<{ table: string; patch: { email_opted_out_at: string } }> = []
  let profiles = 0
  const deps: UnsubscribeDeps = {
    secret,
    now: () => new Date("2026-12-10T20:00:00.000Z"),
    isSuppressed: async (email) => emails.has(email),
    suppress: async (email) => { emails.add(email) },
    optOutSubscriber: async (email, at) => {
      await optOutSubscriberEmail(email, at, {
        updateNewsletter: async (_address, patch) => {
          patches.push({ table: "newsletter_subscribers", patch })
          return [{ user_id: "user-1" }]
        },
        updateProfiles: async (_ids, patch) => {
          profiles += 1
          patches.push({ table: "profiles", patch })
        },
      })
    },
  }
  return { emails, patches, profiles: () => profiles, deps }
}

const post = (token: string, body: string) => new Request(
  "https://www.white80.io/unsubscribe?token=" + encodeURIComponent(token),
  { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body },
)

test("a bad token is rejected and a one-click POST suppresses without touching billing columns", async () => {
  const store = memory()
  const bad = await handleUnsubscribe(post("v1.bad.token", "List-Unsubscribe=One-Click"), store.deps)
  assert.equal(bad.status, 400)
  assert.match(await bad.text(), /not valid/)
  assert.equal(store.emails.size, 0)

  const first = await handleUnsubscribe(post(VECTOR_TOKEN, "List-Unsubscribe=One-Click"), store.deps)
  assert.equal(first.status, 200)
  assert.equal(await first.text(), "Unsubscribed")
  assert.deepEqual([...store.emails], ["subscriber@example.com"])
  assert.deepEqual(store.patches.map((entry) => Object.keys(entry.patch)), [["email_opted_out_at"], ["email_opted_out_at"]])
  assert.equal(store.profiles(), 1)

  const again = await handleUnsubscribe(post(VECTOR_TOKEN, "List-Unsubscribe=One-Click"), store.deps)
  assert.equal(again.status, 200)
  assert.equal(store.emails.size, 1)

  const page = await handleUnsubscribe(new Request("https://www.white80.io/unsubscribe?token=" + VECTOR_TOKEN), store.deps)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /already unsubscribed/)
  assert.equal(store.emails.size, 1)

  const confirmOnly = memory()
  const shown = await handleUnsubscribe(new Request("https://www.white80.io/unsubscribe?token=" + VECTOR_TOKEN), confirmOnly.deps)
  assert.equal(shown.status, 200)
  const html = await shown.text()
  assert.match(html, /subscriber@example.com/)
  assert.match(html, /confirm/)
  assert.equal(confirmOnly.emails.size, 0)
  const confirmed = await handleUnsubscribe(post(VECTOR_TOKEN, "confirm=unsubscribe"), confirmOnly.deps)
  assert.equal(confirmed.status, 200)
  assert.match(await confirmed.text(), /unsubscribed/i)
  assert.equal(confirmOnly.emails.size, 1)
})

test("opt-out skips profiles when no subscriber row exists and never sends billing fields", async () => {
  const calls: string[] = []
  await optOutSubscriberEmail("subscriber@example.com", "2026-12-10T20:00:00.000Z", {
    updateNewsletter: async (_email, patch) => {
      calls.push("newsletter:" + Object.keys(patch).join(","))
      return []
    },
    updateProfiles: async () => { calls.push("profiles") },
  })
  assert.deepEqual(calls, ["newsletter:email_opted_out_at"])
})

test("suppression list requires a 32-character bearer compared in constant time", async () => {
  let reads = 0
  const deps = { secret: "s".repeat(32), list: async () => { reads += 1; return [" Member@Example.com ", "nope", "other@example.com"] } }
  const call = (authorization?: string, secret = deps.secret) => listSuppressions(
    new Request("https://www.white80.io/api/internal/email-suppressions", { headers: authorization ? { authorization } : {} }),
    { ...deps, secret },
  )
  assert.equal((await call(undefined, "short")).status, 503)
  assert.equal((await call("Bearer short")).status, 401)
  assert.equal((await call("Bearer " + "n".repeat(80))).status, 401)
  assert.equal((await call()).status, 401)
  assert.equal(reads, 0)
  const ok = await call("Bearer " + deps.secret)
  assert.equal(ok.status, 200)
  assert.equal(ok.headers.get("cache-control"), "no-store")
  assert.deepEqual(await ok.json(), { emails: ["member@example.com", "other@example.com"] })
  assert.equal(reads, 1)
  assert.equal(bearerAuthorized("Bearer " + deps.secret, deps.secret), "ok")
  assert.equal(bearerAuthorized("Bearer " + deps.secret + "x", deps.secret), "unauthorized")
})

test("footer and FAQ mention unsubscribe and the postal line is env-only", () => {
  const footer = readFileSync("components/white80/site-footer.tsx", "utf8")
  const faq = readFileSync("app/faq/page.tsx", "utf8") + readFileSync("components/newsletter/faq-section.tsx", "utf8")
  assert.match(footer, /postalAddressFromEnv\(process\.env\.WHITE80_POSTAL_ADDRESS\)/)
  assert.match(footer, /unsubscribe/i)
  assert.doesNotMatch(footer, /set WHITE80_POSTAL_ADDRESS/)
  assert.doesNotMatch(footer, /\d+ [A-Z][a-z]+ (Street|Avenue|Road|Blvd)/)
  assert.match(faq, /unsubscribe/i)
})
