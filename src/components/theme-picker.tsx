'use client'

import { useSyncExternalStore } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { RadioGroup } from '@/components/ui/radio-group'
import { readThemePreference, saveThemePreference, subscribeToTheme, type ThemePreference } from '@/lib/browser/theme'

const OPTIONS: { value: ThemePreference; label: string; description?: string; icon: IconName }[] = [
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Oscuro', icon: 'moon' },
  { value: 'system', label: 'Automático', description: 'Igual que tu celular', icon: 'mobile' },
]

/**
 * Light, dark or "like the device" (Ajustes → Apariencia). The choice is saved on the device and
 * applies at once to every open tab. On the server (and until hydration) "Automático" is checked:
 * the stored value only exists in the browser, useSyncExternalStore swaps it in without a mismatch.
 */
export function ThemePicker() {
  const preference = useSyncExternalStore(subscribeToTheme, readThemePreference, () => 'system' as const)
  return (
    <RadioGroup
      legend="Tema"
      name="theme"
      value={preference}
      onChange={saveThemePreference}
      options={OPTIONS.map(({ value, label, description, icon }) => ({
        value,
        description,
        label: (
          <span className="flex items-center gap-2">
            <Icon name={icon} className="size-5 text-muted" />
            {label}
          </span>
        ),
      }))}
    />
  )
}
