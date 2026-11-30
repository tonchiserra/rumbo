import { TownSwitcher } from '@/components/town-switcher'
import { listTowns } from '@/lib/data/towns'
import type { Town } from '@/lib/data/types'

/**
 * Top of the home page, like a ride app: where you are, a button that switches town. The settings
 * are a section of the bottom bar. Cached: the towns change rarely.
 */
export async function HomeHeader({ town }: { town: Town }) {
  const towns = await listTowns()
  return (
    <header className="flex min-h-11 items-center">
      <TownSwitcher towns={towns} current={{ slug: town.slug, name: town.name, province: town.province }} />
    </header>
  )
}
