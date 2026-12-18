/**
 * Couriers the store ships with inside Sri Lanka. They don't offer a stable public tracking link to
 * deep-link to, so orders show the courier and tracking number and the customer tracks it with them.
 */
export const CARRIERS = ["Domex", "Pronto", "Sri Lanka Post"] as const

export type Carrier = (typeof CARRIERS)[number]
