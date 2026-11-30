export const NEWSLETTER = {
  id: "white80-newsletter",
  name: "White 80 Pro",
  description: "Daily market intelligence, qualitative issuer research and scenario lab.",
  priceInCents: 4900,
  interval: "month" as const,
  trialDays: 7,
}

export const DELIVERY = {
  // Unified Railway pipeline sends once at 5:30 AM PT.
  premarket: "8:30 AM ET (5:30 AM PT)",
  confirmation: "Not offered",
}
