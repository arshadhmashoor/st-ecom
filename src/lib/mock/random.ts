/**
 * Seeded pseudo-random numbers (mulberry32) so the demo data is identical on every render and
 * every build. Math.random() would make prerendered pages differ from what the client hydrates.
 */
export function createRandom(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(list: readonly T[]): T => list[Math.floor(next() * list.length)],
    chance: (p: number) => next() < p,
  }
}

/** The fixed "today" of the demo data. */
export const MOCK_NOW = "2026-12-17T12:00:00Z"

const DAY = 86_400_000

export function daysAgo(days: number, hour = 10, minute = 0): string {
  const d = new Date(Date.parse(MOCK_NOW) - days * DAY)
  d.setUTCHours(hour, minute, 0, 0)
  return d.toISOString()
}

export function addHours(iso: string, hours: number): string {
  return new Date(Date.parse(iso) + hours * 3_600_000).toISOString()
}
