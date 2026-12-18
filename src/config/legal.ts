/**
 * Business details for the terms of service and privacy policy. A value in [square brackets] is a
 * placeholder that hasn't been confirmed yet: the legal pages show it highlighted until it's replaced.
 * The marked assumptions are defaults chosen for a Sri Lankan store; change them if they're wrong.
 * docs/legal-review.md lists every assumption and the code each statement relies on.
 */
export const legalConfig = {
  /** The registered business (sole proprietorship, partnership or company) that runs the store. */
  entityName: "[Legal entity name]",
  /** Its registered business address. */
  businessAddress: "[Registered business address]",
  /** Where customers send questions, return requests and account deletion requests. */
  contactEmail: "[Contact email]",
  /** Assumption: Sri Lankan law, with disputes heard by the courts of Colombo. */
  governingLaw: "Sri Lanka",
  courts: "Colombo",
  /** Assumption: adults only (the age of majority in Sri Lanka), or younger with a parent's permission. */
  minimumAge: 18,
  /** Matches the storefront's "30-day returns" and "1-year warranty" promises. */
  returnDays: 30,
  warrantyMonths: 12,
  /** How long order records are kept after an order (tax and accounting records). */
  orderRecordRetention: "[Retention period, e.g. 7 years]",
  termsUpdated: "December 18, 2026",
  privacyUpdated: "December 18, 2026",
  /**
   * The store takes payments in Stripe's test mode only (src/server/services/stripe.ts accepts test
   * keys only), so the terms include a "Test mode" section. Set to false when real payments start.
   */
  testMode: true,
} as const

/** True while a value is still a [placeholder]. */
export const isPlaceholder = (value: string) => value.startsWith("[")
