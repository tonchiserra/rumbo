import { describe, expect, it } from 'vitest'
import { parseThemePreference, resolveTheme, THEME_SCRIPT, THEME_STORAGE_KEY, type Theme } from './theme'

describe('parseThemePreference', () => {
  it('keeps the known preferences and falls back to the system setting', () => {
    expect(parseThemePreference('light')).toBe('light')
    expect(parseThemePreference('dark')).toBe('dark')
    expect(parseThemePreference('system')).toBe('system')
    expect(parseThemePreference(null)).toBe('system')
    expect(parseThemePreference('sepia')).toBe('system')
  })
})

describe('resolveTheme', () => {
  it('follows the system only when asked to', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })
})

/** Runs the inline script against a stored value and a system setting, and returns the theme it set. */
function runScript(stored: string | null, systemDark: boolean, storageFails = false): Theme | undefined {
  const dataset: { theme?: Theme } = {}
  const window = { matchMedia: () => ({ matches: systemDark }) }
  const localStorage = {
    getItem: (key: string) => {
      if (storageFails) throw new Error('blocked')
      return key === THEME_STORAGE_KEY ? stored : null
    },
  }
  const document = { documentElement: { dataset } }
  new Function('window', 'localStorage', 'document', THEME_SCRIPT)(window, localStorage, document)
  return dataset.theme
}

describe('THEME_SCRIPT', () => {
  it('applies the same rule as resolveTheme before the first paint', () => {
    for (const stored of ['light', 'dark', 'system', null]) {
      for (const systemDark of [true, false]) {
        expect(runScript(stored, systemDark)).toBe(resolveTheme(parseThemePreference(stored), systemDark))
      }
    }
  })

  it('leaves the page alone when storage is not available', () => {
    expect(runScript('dark', true, true)).toBeUndefined()
  })
})
