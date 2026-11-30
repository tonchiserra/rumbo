import type { IconName } from '@/components/icon'
import { NAV_FORWARD, NAV_LATERAL } from '@/components/page-transition'
import { ShortcutLink } from '@/components/ui/shortcut'

type Shortcut = { segment: string; label: string; icon: IconName; forward?: boolean }

/** The places people look for most, one tap from the home page (the bottom bar has the rest). */
const SHORTCUTS: Shortcut[] = [
  { segment: 'conductores', label: 'Conductores', icon: 'users' },
  { segment: 'guardias', label: 'Guardias', icon: 'calendar' },
  { segment: 'tarifas', label: 'Tarifas', icon: 'banknote' },
  { segment: 'viajes/publicar', label: 'Publicar viaje', icon: 'plus', forward: true },
]

export function Shortcuts({ town }: { town: string }) {
  return (
    <nav aria-label="Accesos directos">
      <ul className="grid grid-cols-4 gap-3">
        {SHORTCUTS.map((shortcut) => (
          <li key={shortcut.segment}>
            <ShortcutLink
              href={`/${town}/${shortcut.segment}`}
              transitionTypes={shortcut.forward ? NAV_FORWARD : NAV_LATERAL}
              icon={shortcut.icon}
              label={shortcut.label}
            />
          </li>
        ))}
      </ul>
    </nav>
  )
}
