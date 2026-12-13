import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { test } from "node:test"

const migration = readFileSync("supabase/migrations/202612130001_lock_profile_billing_columns.sql", "utf8")
const webhook = readFileSync("app/api/webhooks/stripe/route.ts", "utf8")
const verifyCheckout = readFileSync("app/actions/verify-checkout.ts", "utf8")
const stripeAction = readFileSync("app/actions/stripe.ts", "utf8")
const membership = readFileSync("app/actions/newsletter-account.ts", "utf8")
const onboarding = readFileSync("app/onboarding/legacy-onboarding.tsx", "utf8")

test("migration keeps billing columns server-managed and leaves scanner self-edits", () => {
  assert.match(migration, /protect_profile_billing_columns/)
  assert.match(migration, /stripe_customer_id is distinct from old\.stripe_customer_id/)
  assert.match(migration, /subscription_status is distinct from old\.subscription_status/)
  assert.match(migration, /subscription_id is distinct from old\.subscription_id/)
  assert.match(migration, /subscription_end_date is distinct from old\.subscription_end_date/)
  assert.match(migration, /current_user in \('service_role', 'postgres', 'supabase_admin'\)/)

  const updateGrant = migration.match(/grant update \(\s*([^)]+)\) on table public\.profiles to authenticated/i)
  assert.ok(updateGrant, "authenticated UPDATE grant missing")
  const columns = updateGrant[1].split(",").map((column) => column.trim())
  assert.deepEqual(columns, [
    "polygon_api_key",
    "anthropic_api_key",
    "onboarding_completed",
    "updated_at",
  ])
  for (const blocked of ["subscription_status", "stripe_customer_id", "subscription_id", "subscription_end_date"]) {
    assert.equal(columns.includes(blocked), false)
  }

  assert.match(migration, /revoke all privileges on table public\.profiles from anon, public/)
  assert.match(migration, /revoke all privileges on table public\.newsletter_subscribers from anon, public/)
  assert.match(migration, /revoke all privileges on table public\.watchlists from anon, public/)
  assert.match(migration, /revoke all privileges on table public\.tracked_signals from anon, public/)
  assert.match(migration, /revoke all privileges on table public\.tracker_logs from anon, public/)
  assert.match(migration, /revoke insert, update, delete, truncate, references, trigger on table public\.newsletter_subscribers from authenticated/)
  assert.match(migration, /with check \(\(select auth\.uid\(\)\) = id\)/)
  assert.doesNotMatch(migration, /drop column/i)
})

test("Stripe and membership writes use the service role", () => {
  assert.match(webhook, /SUPABASE_SERVICE_ROLE_KEY/)
  assert.match(webhook, /subscription_status: "active"/)
  assert.match(webhook, /subscription_id: subscriptionId/)
  assert.match(webhook, /subscription_end_date: periodEndIso\(subscription\)/)
  assert.match(webhook, /stripe_customer_id/)
  assert.match(webhook, /subscription_status: "past_due"/)
  assert.match(webhook, /subscription_status: "canceled"/)
  assert.doesNotMatch(webhook, /@\/lib\/supabase\/server/)

  assert.match(verifyCheckout, /createAdminClient\(\)/)
  assert.match(verifyCheckout, /subscription_status: "active"/)
  assert.match(verifyCheckout, /stripe_customer_id: session\.customer as string/)
  assert.doesNotMatch(verifyCheckout, /supabase\s*\.from\("profiles"\)\s*\.update/)

  assert.match(stripeAction, /createAdminClient\(\)/)
  assert.match(stripeAction, /stripe_customer_id: customerId/)
  assert.doesNotMatch(stripeAction, /supabase\s*\.from\("profiles"\)\s*\.update/)

  assert.match(membership, /createAdminClient\(\)/)
  assert.match(membership, /subscription_status: updated\.status/)
})

test("legacy onboarding still edits only the columns users are allowed to save", () => {
  assert.match(onboarding, /polygon_api_key: polygonKey/)
  assert.match(onboarding, /anthropic_api_key: anthropicKey/)
  assert.match(onboarding, /onboarding_completed: true/)
  assert.doesNotMatch(onboarding, /subscription_status:/)
  assert.doesNotMatch(onboarding, /stripe_customer_id:/)
})

test("scratch database proves the hole, then the lock and the webhook writes", { skip: existsSync("/usr/bin/psql") ? false : "psql is not installed" }, () => {
  execFileSync("sudo", ["-u", "postgres", "psql", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c", "drop database if exists white80_billing_lock_scratch"], { stdio: "pipe" })
  execFileSync("sudo", ["-u", "postgres", "psql", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c", "create database white80_billing_lock_scratch"], { stdio: "pipe" })
  execFileSync("sudo", ["-u", "postgres", "psql", "-d", "white80_billing_lock_scratch", "-v", "ON_ERROR_STOP=1", "-f", "scripts/verify-profile-billing-lock.sql"], { stdio: "pipe" })
})
