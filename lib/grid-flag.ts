import { isGridFamilyPath } from "./grid-shared"

export const GRID_API_PATHS = ["/api/grid-waitlist", "/api/grid-event"] as const

export function isGridApiPath(pathname: string): boolean {
  return (GRID_API_PATHS as readonly string[]).includes(pathname)
}

type GridEnv = Record<string, string | undefined>

/** Off unless the env var is exactly "true" or "1". Unset, empty, and "false" stay off. */
export function isGridPageEnabled(env: GridEnv): boolean {
  const value = env.GRID_PAGE_ENABLED?.trim().toLowerCase()
  return value === "1" || value === "true"
}

export function gridAccess(pathname: string, env: GridEnv): "allow" | "deny" | "ignore" {
  if (!isGridFamilyPath(pathname) && !isGridApiPath(pathname)) return "ignore"
  return isGridPageEnabled(env) ? "allow" : "deny"
}

/** Off unless the flag is true or 1 and both the audience id and API key are set. */
export function resendAudienceEnabled(env: GridEnv): boolean {
  const flag = env.GRID_RESEND_AUDIENCE_ENABLED?.trim().toLowerCase()
  const on = flag === "1" || flag === "true"
  return on && !!env.GRID_RESEND_AUDIENCE_ID?.trim() && !!env.RESEND_API_KEY?.trim()
}
