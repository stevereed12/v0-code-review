import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { test } from "node:test"

const ts = createRequire(import.meta.url)("typescript")
const source = readFileSync("lib/newsletter-subscribers.ts", "utf8")
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2022 },
})

const ended = { status: "canceled", user_id: "member", stripe_subscription_id: "sub_ended" }
const missing = { code: "resource_missing", param: "customer" }

// Exercise the server lookup without connecting to a real Supabase or Stripe account.
function lookup({ error, subscriptionId = null, active = false } = {}) {
  const rows = {
    newsletter_subscribers: ended,
    profiles: { stripe_customer_id: "cus_old", subscription_id: subscriptionId, subscription_status: "active" },
  }
  const admin = {
    from(table) {
      return {
        select() { return this },
        eq(column, value) {
          assert.equal(column, table === "profiles" ? "id" : "user_id")
          assert.equal(value, "member")
          return this
        },
        async maybeSingle() { return { data: rows[table], error: null } },
      }
    },
  }
  const sub = { customer: "cus_old", id: "sub_pro", status: "active", items: { data: [] } }
  class MockStripe {
    subscriptions = {
      async list({ customer }) {
        assert.equal(customer, "cus_old")
        if (error) throw error
        return { data: active ? [sub] : [] }
      },
      async retrieve(id) {
        assert.equal(id, subscriptionId)
        if (error) throw error
        return sub
      },
    }
  }
  const mocks = {
    stripe: MockStripe,
    "@/lib/supabase/admin": { createAdminClient: () => admin },
    "@/lib/newsletter": { NEWSLETTER: {} },
    "@/lib/newsletter-checkout-config": { newsletterCheckoutKey: () => "mock" },
  }
  const module = {}
  new Function("exports", "require", outputText)(module, name => mocks[name])
  return module.getSubscriberForUser({ id: "member" }, { throwOnError: true })
}

test("a stale legacy customer does not hide an ended newsletter subscription", async () => {
  assert.deepEqual(await lookup({ error: missing }), ended)
  assert.deepEqual(await lookup(), ended)
})

test("an active Pro subscription still takes priority over an ended trial", async () => {
  assert.equal((await lookup({ active: true })).stripe_subscription_id, "sub_pro")
  assert.equal((await lookup({ subscriptionId: "sub_pro" })).status, "active")
})

test("service errors and missing subscription IDs remain failures", async () => {
  for (const error of [new Error("timeout"), { code: "resource_missing", param: "subscription" }]) {
    await assert.rejects(lookup({ error }), received => received === error)
  }
  await assert.rejects(lookup({ error: missing, subscriptionId: "sub_pro" }), received => received === missing)
})
