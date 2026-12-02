export function isStripeTestKey(key: string) {
  return /^(sk|rk)_test_/.test(key)
}

const PRODUCTION_SUPABASE_REF = "koxzzwklkuwujzdnxjdq"

export function hasIsolatedPreviewDatabase(env = process.env) {
  const ref = env.WHITE80_PREVIEW_SUPABASE_REF
  return !!ref && /^[a-z0-9]{20}$/.test(ref) && ref !== PRODUCTION_SUPABASE_REF &&
    env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") === `https://${ref}.supabase.co` &&
    !!env.NEXT_PUBLIC_SUPABASE_ANON_KEY && !!env.SUPABASE_SERVICE_ROLE_KEY
}

export function vercelPreviewOrigins(env = process.env) {
  return [env.VERCEL_URL, env.VERCEL_BRANCH_URL]
    .filter(host => typeof host === "string" && /^[a-z0-9-]+\.vercel\.app$/.test(host))
    .map(host => `https://${host}`)
}

export function newsletterCheckoutKey(env = process.env): string | undefined {
  if (!env.VERCEL_ENV && (env.VERCEL || env.VERCEL_URL)) return undefined
  if (env.VERCEL_ENV !== "preview") return env.STRIPE_SECRET_KEY

  const key = env.STRIPE_PREVIEW_SECRET_KEY
  return key && isStripeTestKey(key) && hasIsolatedPreviewDatabase(env) ? key : undefined
}
