import { describe, expect, it } from 'vitest'
import { moveItem, sortOrderChanges } from './ordering'

describe('moveItem', () => {
  it('moves an item one place up or down', () => {
    expect(moveItem(['a', 'b', 'c'], 'b', 'up')).toEqual(['b', 'a', 'c'])
    expect(moveItem(['a', 'b', 'c'], 'b', 'down')).toEqual(['a', 'c', 'b'])
  })

  it('returns null at the ends', () => {
    expect(moveItem(['a', 'b'], 'a', 'up')).toBeNull()
    expect(moveItem(['a', 'b'], 'b', 'down')).toBeNull()
  })

  it('returns null for an unknown item', () => {
    expect(moveItem(['a', 'b'], 'z', 'up')).toBeNull()
  })
})

describe('sortOrderChanges', () => {
  it('returns only the items whose position changes, numbered from 1 without gaps', () => {
    const items = [
      { id: 'a', name: 'Dentro del pueblo', sortOrder: 1 },
      { id: 'b', name: 'Rosario', sortOrder: 2 },
      { id: 'c', name: 'Cañada de Gómez', sortOrder: 7 },
    ]
    expect(sortOrderChanges(items, ['b', 'a', 'c'])).toEqual([
      { id: 'b', name: 'Rosario', sortOrder: 1 },
      { id: 'a', name: 'Dentro del pueblo', sortOrder: 2 },
      { id: 'c', name: 'Cañada de Gómez', sortOrder: 3 },
    ])
    expect(sortOrderChanges(items.slice(0, 2), ['a', 'b'])).toEqual([])
  })
})
