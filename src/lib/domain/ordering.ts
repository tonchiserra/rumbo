export type Direction = 'up' | 'down'

/** New order after moving `id` one place. null if it is unknown or already at that end. */
export function moveItem(ids: readonly string[], id: string, direction: Direction): string[] | null {
  const from = ids.indexOf(id)
  const to = direction === 'up' ? from - 1 : from + 1
  if (from === -1 || to < 0 || to >= ids.length) return null
  const moved = ids.filter((other) => other !== id)
  moved.splice(to, 0, id)
  return moved
}

/** Items whose sort_order must change so that it equals their position (from 1) in `orderedIds`. */
export function sortOrderChanges<T extends { id: string; sortOrder: number }>(
  items: readonly T[],
  orderedIds: readonly string[],
): T[] {
  const byId = new Map(items.map((item) => [item.id, item]))
  return orderedIds.flatMap((id, index) => {
    const item = byId.get(id)
    return item && item.sortOrder !== index + 1 ? [{ ...item, sortOrder: index + 1 }] : []
  })
}
