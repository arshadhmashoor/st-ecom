import type { Address, Customer } from "@/lib/types"

import { createRandom, daysAgo } from "./random"

const firstNames = [
  "Olivia", "Liam", "Maya", "Noah", "Priya", "Ethan", "Sofia", "Lucas", "Aisha", "Mason", "Chloe", "Diego",
  "Hannah", "Kenji", "Zara", "Owen", "Leila", "Caleb", "Grace", "Mateo", "Nora", "Isaac", "Elena", "Samuel",
  "Ava", "Jamal", "Ruby", "Arjun", "Ivy", "Marcus", "Lena", "Theo", "Fatima", "Henry", "Mia", "Daniel",
]
const lastNames = [
  "Fernando", "Johnson", "Silva", "Nguyen", "Patel", "Williams", "Garcia", "Kim", "Brown", "Martinez", "Chen",
  "Davis", "Lopez", "Wilson", "Anderson", "Taylor", "Thomas", "Moore", "Jackson", "Lee", "Harris", "Clark",
  "Lewis", "Walker", "Young", "Allen", "Wright", "Scott", "Rivera", "Hughes",
]
const places = [
  { city: "Brooklyn", state: "NY", zip: "11215" },
  { city: "Austin", state: "TX", zip: "78704" },
  { city: "Seattle", state: "WA", zip: "98109" },
  { city: "Denver", state: "CO", zip: "80205" },
  { city: "Chicago", state: "IL", zip: "60614" },
  { city: "San Diego", state: "CA", zip: "92103" },
  { city: "Portland", state: "OR", zip: "97209" },
  { city: "Atlanta", state: "GA", zip: "30307" },
  { city: "Boston", state: "MA", zip: "02116" },
  { city: "Jersey City", state: "NJ", zip: "07302" },
  { city: "Minneapolis", state: "MN", zip: "55408" },
  { city: "Nashville", state: "TN", zip: "37203" },
]
const streets = ["Maple Ave", "Oak Street", "Harbor Way", "Cedar Lane", "Park Place", "Willow Drive", "Lake Road", "Elm Court"]

/** The sample customer whose order history every signed-in account sees until checkout is connected. */
export const demoUser: Customer = {
  id: "u-demo",
  name: "Amara Perera",
  email: "amara.perera@example.com",
  role: "customer",
  createdAt: daysAgo(120),
  city: "Jersey City",
  state: "NJ",
}

export const demoAddress: Address = {
  name: demoUser.name,
  line1: "88 Harbor Way",
  line2: "Apt 12B",
  city: "Jersey City",
  state: "NJ",
  postalCode: "07302",
  country: "US",
}

const rand = createRandom(7)

export const customers: Customer[] = [
  demoUser,
  ...Array.from({ length: 84 }, (_, i): Customer => {
    const first = firstNames[i % firstNames.length]
    const last = rand.pick(lastNames)
    const place = rand.pick(places)
    return {
      id: `u-${String(i + 1).padStart(3, "0")}`,
      name: `${first} ${last}`,
      email: `${first}.${last}${i > 35 ? i : ""}@example.com`.toLowerCase(),
      role: "customer",
      // Spread sign-ups over the last 140 days so "new customers" varies by period.
      createdAt: daysAgo(rand.int(0, 140), rand.int(8, 22)),
      city: place.city,
      state: place.state,
    }
  }),
]

export function addressFor(customer: Customer): Address {
  if (customer.id === demoUser.id) return demoAddress
  const place = places.find((p) => p.city === customer.city) ?? places[0]
  const n = (customer.id.charCodeAt(customer.id.length - 1) * 7) % 400
  return {
    name: customer.name,
    line1: `${n + 12} ${streets[n % streets.length]}`,
    city: place.city,
    state: place.state,
    postalCode: place.zip,
    country: "US",
  }
}
