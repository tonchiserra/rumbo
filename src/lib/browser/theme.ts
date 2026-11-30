import { THEME_COLOR } from '@/lib/config/app'

/**
 * Light and dark theme (Ajustes → Apariencia). The choice lives in localStorage, never in a cookie:
 * the public site sets no cookies and its pages stay cached for everyone. The root layout runs
 * THEME_SCRIPT in <head>, before the first paint, and <ThemeWatcher> keeps it up to date afterwards.
 */
export type ThemePreference = 'light' | 'dark' | 'system'
export type Theme = 'light' | 'dark'

export const THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system']

export const THEME_STORAGE_KEY = 'rumbo-theme'

/** Browser chrome color per theme: the page background (--color-background in globals.css). */
export const THEME_COLORS: Record<Theme, string> = { light: THEME_COLOR, dark: '#0d0d10' }

export const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Event fired on this tab when the preference changes (`storage` only reaches the other tabs). */
const CHANGE_EVENT = 'rumbo-theme-change'

/** Anything stored that is not a known preference (or nothing) means "follow the system". */
export function parseThemePreference(value: unknown): ThemePreference {
  return THEME_PREFERENCES.includes(value as ThemePreference) ? (value as ThemePreference) : 'system'
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light'
  return preference
}

/**
 * Inline script for <head>: the same rule as resolveTheme, written without imports because it runs
 * while the HTML is parsed, before any bundle. Any failure (no localStorage) leaves the light theme.
 */
export const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var d=p==="dark"||(p!=="light"&&window.matchMedia(${JSON.stringify(DARK_QUERY)}).matches);document.documentElement.dataset.theme=d?"dark":"light"}catch(e){}})()`

export function readThemePreference(): ThemePreference {
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return 'system'
  }
}

/**
 * Puts the theme on <html> and on the browser chrome. The theme-color metas come with a media query
 * per scheme (root layout viewport); a forced theme overrides both, "system" puts them back.
 */
export function applyThemePreference(preference: ThemePreference): void {
  const theme = resolveTheme(preference, window.matchMedia(DARK_QUERY).matches)
  document.documentElement.dataset.theme = theme
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const scheme: Theme = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = THEME_COLORS[preference === 'system' ? scheme : theme]
  }
}

/** Saves the choice and applies it, cross-fading the page where View Transitions exist. */
export function saveThemePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Private mode without storage: the theme still changes for this visit.
  }
  const apply = () => applyThemePreference(preference)
  if (typeof document.startViewTransition === 'function') document.startViewTransition(apply)
  else apply()
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

/**
 * Changes that come from outside this tab's own picker: another tab saved a preference (`storage`)
 * or the device setting changed, which is what "system" resolves to (the media query).
 */
export function subscribeToOutsideThemeChanges(onChange: () => void): () => void {
  const media = window.matchMedia(DARK_QUERY)
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) onChange()
  }
  window.addEventListener('storage', onStorage)
  media.addEventListener('change', onChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    media.removeEventListener('change', onChange)
  }
}

/** For useSyncExternalStore in the picker: the outside changes plus a save in this tab (CHANGE_EVENT). */
export function subscribeToTheme(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange)
  const unsubscribe = subscribeToOutsideThemeChanges(onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    unsubscribe()
  }
}
