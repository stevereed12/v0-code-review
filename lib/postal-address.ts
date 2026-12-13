/** Mailing address for the public footer. Blank values stay hidden; nothing is invented here. */
export function postalAddressFromEnv(value: string | undefined | null): string | null {
  const trimmed = value?.trim() ?? ""
  return trimmed.length > 0 ? trimmed : null
}
