import { AvailableNow } from '@/components/available-now'
import { listAvailabilities } from '@/lib/data/availabilities'
import { listDrivers } from '@/lib/data/drivers'
import { summarizeDriver } from '@/lib/data/mappers'
import type { Town } from '@/lib/data/types'

export async function AvailableDrivers({ town }: { town: Town }) {
  const [drivers, availabilities] = await Promise.all([listDrivers(town.id), listAvailabilities(town.id)])
  return (
    <AvailableNow
      townId={town.id}
      townSlug={town.slug}
      timeZone={town.config.timeZone}
      drivers={drivers.map(summarizeDriver)}
      initial={availabilities}
    />
  )
}
