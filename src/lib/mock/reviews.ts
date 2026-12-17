import type { DepartmentSlug } from "@/config/categories"
import type { Review } from "@/lib/types"

import { products } from "./products"
import { createRandom, daysAgo } from "./random"

const authors = [
  "Nadia R.", "Chris P.", "Tharindu S.", "Emily W.", "Jordan K.", "Sanjay M.", "Laura B.", "Kevin O.",
  "Dilani F.", "Marco T.", "Hiro N.", "Beth A.", "Ravi J.", "Claire D.", "Sam L.", "Yasmin H.",
]

// Each department's lines have to read true for every product in it (a webcam and a controller share one list).
const byDepartment: Record<DepartmentSlug, { title: string; body: string }[]> = {
  "phones-tablets": [
    { title: "Fast and smooth", body: "Switched from a two-year-old flagship and honestly can't tell the difference day to day. Battery easily lasts into the next morning." },
    { title: "Great screen", body: "The display is bright enough to read outside at noon. Setup took ten minutes and moving my data over just worked." },
    { title: "Camera is the highlight", body: "Night photos are much cleaner than I expected. Portraits look natural, not over-processed." },
    { title: "Solid value", body: "Feels premium in the hand. Only wish it came with a charger, but the store's 30W one pairs perfectly." },
  ],
  audio: [
    { title: "Rich, balanced sound", body: "Not too much bass and vocals are clear. Pairing with my phone took seconds." },
    { title: "Great for calls", body: "Colleagues say I sound clearer than before. Setup was painless." },
    { title: "Beautifully built", body: "Feels premium in the hand and looks even better on my desk." },
    { title: "Worth every penny", body: "Compared a few options in this price range and this one sounds the best by a distance." },
  ],
  "charging-power": [
    { title: "Charges quickly", body: "Goes from 20% to 80% in about the time it takes to make breakfast. Doesn't get hot like my old one." },
    { title: "Tidy and well made", body: "Neat, well finished and stays cool. Looks good on my desk too." },
    { title: "Perfect for travel", body: "Took it on a week-long trip and never worried about battery. Small enough for my jacket pocket." },
    { title: "Does exactly what it says", body: "Solid build, no coil whine, and it feels like it will last years." },
  ],
  "cases-protection": [
    { title: "Fits perfectly", body: "Lines up exactly and the edges sit flush. Feels like it was made for my device, because it was." },
    { title: "Great quality", body: "Even nicer in person. Feels premium without adding bulk." },
    { title: "Survived a drop already", body: "Dropped my phone on tile the first week and there's not a mark on it." },
    { title: "Does the job well", body: "Easy to fit, no fuss, and it still looks new after a month." },
  ],
  "computer-gaming": [
    { title: "Upgraded my desk", body: "Looks clean and minimal next to my laptop. Feels far better than the price suggests." },
    { title: "Works first time", body: "Plugged in and it just worked on both my laptop and tablet. No drivers to hunt down." },
    { title: "Solid build", body: "Feels sturdy and well finished. A clear step up from the generic one it replaced." },
    { title: "Great for work and play", body: "I use it for calls during the day and games at night. Zero complaints so far." },
  ],
  wearables: [
    { title: "Accurate tracking", body: "GPS matches my running app and the heart-rate readings line up with a chest strap." },
    { title: "Battery lasts", body: "I charge it twice a week. Sleep tracking has genuinely changed my bedtime." },
    { title: "Comfortable all day", body: "Light enough to forget about, and notifications are easy to read at a glance." },
    { title: "Good value", body: "Does everything I need without the subscription nags." },
  ],
  storage: [
    { title: "Fast transfers", body: "Backed up 60 GB of photos from my phone in a few minutes. Stays cool too." },
    { title: "Tough little thing", body: "Lives in my camera bag and has taken a few knocks without complaint." },
    { title: "As advertised", body: "Real-world speeds are close to the spec sheet. Works with everything I own." },
    { title: "Reliable", body: "Recording 4K video to it with zero dropped frames so far." },
  ],
  "mounts-creator": [
    { title: "Beautifully made", body: "Heavier and better finished than it looks in photos. Doesn't wobble at all." },
    { title: "Rock solid", body: "Holds my phone steady and stays exactly where I put it. Sets up in seconds." },
    { title: "Great for content", body: "Using it for overhead cooking videos. Adjusts easily and stays put." },
    { title: "Simple and sturdy", body: "Exactly what I needed for video calls at the right angle." },
  ],
}

/** Lower ratings get their own words, so a 2-star review never carries a 5-star title. */
const mixed = {
  3: { title: "Good, with a couple of caveats", body: "Does the job, but delivery ran a day late and the box arrived a bit dented." },
  2: { title: "Not quite for me", body: "It works, but it didn't live up to the photos for me. Support offered a return straight away, which I appreciated." },
} as const

const rand = createRandom(99)

function generate(): Review[] {
  const out: Review[] = []
  for (const p of products) {
    if (p.ratingCount === 0) continue
    const pool = byDepartment[p.department]
    const count = Math.min(6, 3 + (p.ratingCount % 4))
    for (let i = 0; i < count; i++) {
      const tpl = pool[(i + p.id.length) % pool.length]
      // Mostly 5s and 4s, matching the product's average.
      const r = rand.next()
      const rating = p.ratingAvg >= 4.6 ? (r < 0.75 ? 5 : r < 0.95 ? 4 : 3) : r < 0.55 ? 5 : r < 0.88 ? 4 : r < 0.96 ? 3 : 2
      out.push({
        id: `r-${p.id}-${i + 1}`,
        productId: p.id,
        author: authors[(i * 5 + p.ratingCount) % authors.length],
        rating,
        title: rating === 3 || rating === 2 ? mixed[rating].title : tpl.title,
        body: rating === 3 || rating === 2 ? mixed[rating].body : tpl.body,
        status: rand.chance(0.06) ? "hidden" : "published",
        verified: rand.chance(0.85),
        createdAt: daysAgo(rand.int(1, 80), rand.int(8, 22)),
      })
    }
  }
  return out.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

export const reviews: Review[] = generate()
