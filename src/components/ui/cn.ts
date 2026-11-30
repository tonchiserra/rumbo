/** Joins class names, skipping empty values: `cn('a', active && 'b', undefined)` → `'a b'`. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}
