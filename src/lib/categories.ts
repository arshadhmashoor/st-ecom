import { categoryTree, type DepartmentSlug } from "@/config/categories"

export type Department = (typeof categoryTree)[number]

export type CategoryMatch = {
  department: Department
  /** Set when the slug is a subcategory rather than a department. */
  sub?: { slug: string; name: string }
}

/** Looks up a department or subcategory by slug. */
export function findCategory(slug: string): CategoryMatch | undefined {
  for (const department of categoryTree) {
    if (department.slug === slug) return { department }
    const sub = department.children.find((c) => c.slug === slug)
    if (sub) return { department, sub }
  }
  return undefined
}

/** The department a subcategory belongs to. Throws on an unknown slug so typos in seed data fail fast. */
export function departmentOf(categorySlug: string): DepartmentSlug {
  const match = findCategory(categorySlug)
  if (!match) throw new Error(`Unknown category slug: ${categorySlug}`)
  return match.department.slug
}

export function categoryName(slug: string): string {
  const match = findCategory(slug)
  return match?.sub?.name ?? match?.department.name ?? slug
}

export const allCategorySlugs = categoryTree.flatMap((d) => [d.slug, ...d.children.map((c) => c.slug)])
