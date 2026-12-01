import { Icon } from '@/components/icon'
import { NAV_FORWARD } from '@/components/page-transition'
import { CardLink } from '@/components/ui/card'
import { IconTile } from '@/components/ui/icon-tile'

/**
 * The ride app's "¿A dónde vas?" on top of the home page: it opens the ride request form
 * (spec "Ride requests"). Static, so the home page stays cached.
 */
export function RequestRideEntry({ town }: { town: string }) {
  return (
    <CardLink href={`/${town}/pedir`} transitionTypes={NAV_FORWARD} padding="sm" className="group flex items-center gap-4">
      <IconTile icon="mapPin" tone="accent" size="md" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-display text-lg font-semibold">¿A dónde vas?</span>
        <span className="text-sm text-muted">Pedí un remis y te avisamos cuando un conductor lo acepte.</span>
      </span>
      <Icon name="arrowRight" className="size-5 shrink-0 text-accent-ink transition-[translate] duration-200 ease-snappy motion-safe:group-hover:translate-x-0.5" />
    </CardLink>
  )
}
