import { Icon } from '@/components/icon'
import { NAV_LATERAL } from '@/components/page-transition'
import { IconTile } from '@/components/ui/icon-tile'
import { ListRow, ListRowLink } from '@/components/ui/list-row'
import { APP_NAME } from '@/lib/config/app'
import type { TownOption } from '@/lib/data/types'

/**
 * The towns where Rumbo works, to switch to another one (Ajustes → Localidad and the location button
 * on the home page). The current town is a static row with a check; the others link to their home.
 * `onNavigate` lets a sheet close itself when a town is picked.
 */
export function TownPicker({
  towns,
  current,
  onNavigate,
}: {
  towns: readonly TownOption[]
  current: string
  onNavigate?: () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {towns.map((town) => (
          <li key={town.slug}>
            {town.slug === current ? (
              <ListRow
                leading={<IconTile icon="mapPin" tone="accent" />}
                title={town.name}
                description={town.province}
                trailing={
                  <span className="flex items-center gap-1 text-sm font-semibold text-accent-ink">
                    <Icon name="check" className="size-5" />
                    Elegida
                  </span>
                }
              />
            ) : (
              <ListRowLink
                href={`/${town.slug}`}
                transitionTypes={NAV_LATERAL}
                onNavigate={onNavigate}
                leading={<IconTile icon="mapPin" />}
                title={town.name}
                description={town.province}
              />
            )}
          </li>
        ))}
      </ul>
      {towns.length <= 1 ? (
        <p className="px-1 text-sm text-muted">
          Por ahora {APP_NAME} funciona en {towns[0]?.name ?? 'un solo pueblo'}. Pronto vamos a sumar más pueblos de la zona.
        </p>
      ) : null}
    </div>
  )
}
