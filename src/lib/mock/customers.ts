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
/** Towns across Sri Lanka; `state` holds the district and `zip` the 5-digit postal code. */
const places = [
  { city: "Colombo 03", state: "Colombo", zip: "00300" },
  { city: "Nugegoda", state: "Colombo", zip: "10250" },
  { city: "Dehiwala", state: "Colombo", zip: "10350" },
  { city: "Kandy", state: "Kandy", zip: "20000" },
  { city: "Galle", state: "Galle", zip: "80000" },
  { city: "Negombo", state: "Gampaha", zip: "11500" },
  { city: "Kurunegala", state: "Kurunegala", zip: "60000" },
  { city: "Jaffna", state: "Jaffna", zip: "40000" },
  { city: "Matara", state: "Matara", zip: "81000" },
  { city: "Kalutara", state: "Kalutara", zip: "12000" },
  { city: "Batticaloa", state: "Batticaloa", zip: "30000" },
  { city: "Anuradhapura", state: "Anuradhapura", zip: "50000" },
]
const streets = ["Galle Road", "Kandy Road", "Temple Road", "Station Road", "Hospital Road", "Lake Drive", "Flower Road", "Main Street"]

/** The sample customer whose order history every signed-in account sees until checkout is connected. */
export const demoUser: Customer = {
  id: "u-demo",
  name: "Amara Perera",
  email: "amara.perera@example.com",
  role: "customer",
  createdAt: daysAgo(120),
  city: "Colombo 07",
  state: "Colombo",
}

export const demoAddress: Address = {
  name: demoUser.name,
  line1: "No. 88, Flower Road",
  line2: "Flat 12B",
  city: "Colombo 07",
  state: "Colombo",
  postalCode: "00700",
  country: "LK",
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
    line1: `No. ${n + 12}, ${streets[n % streets.length]}`,
    city: place.city,
    state: place.state,
    postalCode: place.zip,
    country: "LK",
  }
}
