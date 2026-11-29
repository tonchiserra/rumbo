import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ContactButtons } from '@/components/contact-buttons'
import { DriverAvatar } from '@/components/driver-avatar'
import { EmptyState } from '@/components/empty-state'
import { FareList } from '@/components/fare-list'
import { NAV_BACK, PageTransition } from '@/components/page-transition'
import { Skeleton } from '@/components/skeleton'
import { UpcomingDutyShifts } from '@/components/upcoming-duty-shifts'
import { APP_NAME } from '@/lib/config/app'
import { getDriver, listDrivers } from '@/lib/data/drivers'
import { getDutyShifts } from '@/lib/data/duty-shifts'
import { getFares } from '@/lib/data/fares'
import { getTown, getTownOrNotFound } from '@/lib/data/towns'
import { contactMessage } from '@/lib/domain/contact'
import { upcomingDutyShifts } from '@/lib/domain/duty-shifts'
import { resolveFares } from '@/lib/domain/fares'
import { vehicleText } from '@/lib/domain/format'
import { isValidSlug } from '@/lib/domain/slug'
import { addDays, localParts, toIsoDate } from '@/lib/domain/time-zone'
import { referenceTime } from '@/lib/time'

// Fixed title: generateMetadata with params would make a page that is static today dynamic.
export const metadata: Metadata = { title: 'Conductor' }

/** "_" is not a valid slug: if there are no drivers, the only prerendered param responds with 404. */
const NO_DRIVERS = '_'

export async function generateStaticParams({ params }: { params: { town: string } }) {
  const town = await getTown(params.town)
  const drivers = town ? await listDrivers(town.id) : []
  // With Cache Components an empty list is not allowed (build error).
  return drivers.length > 0 ? drivers.map((driver) => ({ slug: driver.slug })) : [{ slug: NO_DRIVERS }]
}

type Props = PageProps<'/[town]/conductores/[slug]'>

export default function DriverPage({ params }: Props) {
  return (
    <PageTransition>
      <Suspense fallback={<Skeleton className="mt-4 h-96" />}>
        <Profile params={params} />
      </Suspense>
    </PageTransition>
  )
}

async function Profile({ params }: Pick<Props, 'params'>) {
  const { town: townSlug, slug } = await params
  const town = await getTownOrNotFound(townSlug)
  const driver = isValidSlug(slug) ? await getDriver(town.id, slug) : null
  if (!driver) notFound()

  const reference = await referenceTime()
  const { timeZone } = town.config
  // From yesterday (last night's shift may still be in progress) and 62 days at most (limit of public_duty_shifts).
  const from = addDays(toIsoDate(localParts(new Date(reference), timeZone)), -1)
  const [{ destinations, fares }, shifts] = await Promise.all([
    getFares(town.id),
    getDutyShifts({ id: town.id, slug: town.slug }, from, addDays(from, 62)),
  ])

  const fareRows = resolveFares(
    destinations.map((destination) => destination.id),
    fares.filter((fare) => fare.driverId === driver.id),
    fares.filter((fare) => fare.driverId === null),
  )
  const dutyShifts = upcomingDutyShifts(shifts, driver.id, new Date(reference), town.config, 8)
  const vehicle = vehicleText(driver.vehicle)

  return (
    <article className="flex flex-col gap-6 py-4">
      <Link href={`/${town.slug}/conductores`} transitionTypes={NAV_BACK} className="text-sm underline">
        <span aria-hidden="true">← </span>Volver a conductores
      </Link>

      <header className="flex items-center gap-4">
        <DriverAvatar name={driver.name} photoPath={driver.photoPath} size="large" transitionId={driver.id} />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{driver.name}</h1>
          {vehicle ? <p className="opacity-80">{vehicle}</p> : null}
        </div>
      </header>

      <ContactButtons
        name={driver.name}
        phone={driver.phone}
        whatsapp={driver.whatsapp}
        message={contactMessage({ driverName: driver.name, appName: APP_NAME })}
      />

      {driver.bio ? <p>{driver.bio}</p> : null}

      {driver.services.length > 0 ? (
        <section aria-labelledby="services-title" className="flex flex-col gap-2">
          <h2 id="services-title" className="text-lg font-semibold">
            Servicios
          </h2>
          <ul className="flex flex-wrap gap-2">
            {driver.services.map((service) => (
              <li key={service.slug} className="rounded-full bg-black/5 px-3 py-1 text-sm">
                {service.name}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="fares-title" className="flex flex-col gap-2">
        <h2 id="fares-title" className="text-lg font-semibold">
          Tarifas
        </h2>
        {destinations.length === 0 ? (
          <EmptyState title="Todavía no hay tarifas cargadas" />
        ) : (
          <FareList destinations={destinations} rows={fareRows} referenceTime={reference} markReference />
        )}
      </section>

      <section aria-labelledby="duty-shifts-title" className="flex flex-col gap-2">
        <h2 id="duty-shifts-title" className="text-lg font-semibold">
          Próximas guardias
        </h2>
        <UpcomingDutyShifts shifts={dutyShifts} timeZone={timeZone} />
      </section>
    </article>
  )
}
