'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect } from 'react'
import { applyThemePreference, readThemePreference, subscribeToOutsideThemeChanges } from '@/lib/browser/theme'

/**
 * Keeps the theme in step after the inline script of the root layout set it: re-applies it when
 * React resets <html> (the Strict Mode remount in development) and after a navigation (the
 * theme-color metas), and follows the device setting and the other tabs. A save in this tab is
 * applied by the picker itself, inside its view transition. Renders nothing.
 */
export function ThemeWatcher() {
  const pathname = usePathname()

  useLayoutEffect(() => {
    applyThemePreference(readThemePreference())
  }, [pathname])

  useEffect(() => subscribeToOutsideThemeChanges(() => applyThemePreference(readThemePreference())), [])

  return null
}
