/** What every server action returns: errors are values the form can show, never thrown at the user. */
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string }

export const ok = <T,>(data: T): ActionResult<T> => ({ ok: true, data })
export const done = (): ActionResult => ({ ok: true, data: undefined })
export const fail = (error: string): { ok: false; error: string } => ({ ok: false, error })

type PgError = { code?: unknown; constraint?: unknown; detail?: unknown; cause?: PgError }

/** Postgres error code from the Neon driver, when there is one (e.g. 23505 unique violation). */
export function pgCode(error: unknown): string | undefined {
  const e = error as PgError
  const code = e?.code ?? e?.cause?.code
  return typeof code === "string" ? code : undefined
}

/** The constraint a Postgres error names, e.g. "products_slug_unique". */
export function pgConstraint(error: unknown): string | undefined {
  const e = error as PgError
  const name = e?.constraint ?? e?.cause?.constraint
  return typeof name === "string" ? name : undefined
}

/** The row Postgres complained about, e.g. "Key (sku)=(CR-X-01) already exists." */
export function pgDetail(error: unknown): string | undefined {
  const e = error as PgError
  const detail = e?.detail ?? e?.cause?.detail
  return typeof detail === "string" ? detail : undefined
}
