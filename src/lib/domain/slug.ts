export const MAX_SLUG_LENGTH = 60

/** Must produce values that satisfy the database CHECK: ^[a-z0-9]+(-[a-z0-9]+)*$ */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, '')
}

export function uniqueSlug(base: string, existing: ReadonlySet<string>): string {
  if (!existing.has(base)) return base
  for (let n = 2; ; n++) {
    const suffix = `-${n}`
    const candidate = `${base.slice(0, MAX_SLUG_LENGTH - suffix.length).replace(/-+$/g, '')}${suffix}`
    if (!existing.has(candidate)) return candidate
  }
}

const SLUG_FORMAT = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Same format as the database CHECK. Used to discard invalid URLs before querying (and before creating cache entries). */
export function isValidSlug(text: string): boolean {
  return text.length <= MAX_SLUG_LENGTH && SLUG_FORMAT.test(text)
}
