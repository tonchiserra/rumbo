import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { Icon } from '@/components/icon'
import { NAV_BACK, PageTransition } from '@/components/page-transition'
import { RideControls } from '@/components/ride-controls'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { requireUser } from '@/lib/auth/session'
import { listOwnCarpools } from '@/lib/data/carpools'
import { getTownOrNotFound } from '@/lib/data/towns'
import type { OwnCarpool } from '@/lib/data/types'
import { capitalize, longDate, shortTime } from '@/lib/domain/format'
import { formatPhone } from '@/lib/domain/phone'
import { publishDateLabel, publishDates, seatsText } from '@/lib/domain/shared-rides'
import { localParts, toIsoDate } from '@/lib/domain/time-zone'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { serverNow } from '@/lib/time'
import { CARPOOL_WINDOW_DAYS } from '@/lib/validation/carpool'
import { cancelCarpool, updateCarpoolSeats } from './actions'
import { CarpoolForm } from './carpool-form'

export const metadata: Metadata = { title: 'Publicar un viaje', robots: { index: false, follow: false } }

type Props = PageProps<'/[town]/viajes/publicar'>

const WEEK_MS = 7 * 86_400_000

export default function PublishCarpoolPage({ params }: Props) {
  return (
    <PageTransition>
      <div className="flex flex-col gap-5 py-5">
        <Suspense fallback={<Skeleton className="h-[40rem]" />}>
          <Publish params={params} />
        </Suspense>
      </div>
    </PageTransition>
  )
}

/** Needs an account: without a session it goes to /ingresar and comes back here (`?volver=`). */
async function Publish({ params }: Pick<Props, 'params'>) {
  const { town: slug } = await params
  const town = await getTownOrNotFound(slug)
  const user = await requireUser(`/${town.slug}/viajes/publicar`)
  const now = await serverNow()
  const supabase = await createServerSupabaseClient()
  const own = await listOwnCarpools(supabase, user.id, town.id, new Date(now.getTime() - WEEK_MS))
  const timeZone = town.config.timeZone
  const today = toIsoDate(localParts(now, timeZone))
  const dates = publishDates(today, CARPOOL_WINDOW_DAYS).map((date) => ({ value: date, label: publishDateLabel(date, today, timeZone) }))
  // The contact of the last trip, so the next one starts filled in.
  const last = own.at(-1)

  return (
    <>
      <Link
        href={`/${town.slug}/viajes`}
        transitionTypes={NAV_BACK}
        className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-accent-ink"
      >
        <Icon name="arrowLeft" className="size-5" />
        Volver a viajes
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Publicá tu viaje</h1>
        <p className="text-sm text-muted">
          Si viajás en tu auto, sumá gente y compartan la nafta y los peajes. No es un servicio de transporte: el aporte es solo
          para cubrir gastos.
        </p>
      </div>

      <Card className="flex flex-col gap-4">
        <CarpoolForm
          town={town.slug}
          dates={dates}
          defaults={{
            origin: town.name,
            contactName: last?.contactName ?? '',
            contactPhone: last ? formatPhone(last.contactPhone) : '',
          }}
        />
      </Card>

      {own.length > 0 ? (
        <section aria-labelledby="own-title" className="flex flex-col gap-3">
          <h2 id="own-title" className="text-xl font-semibold">
            Tus viajes
          </h2>
          <ul className="flex flex-col gap-3">
            {own.map((trip) => (
              <li key={trip.id}>
                <OwnCarpoolCard trip={trip} timeZone={timeZone} upcoming={Date.parse(trip.departsAt) > now.getTime()} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}

function OwnCarpoolCard({ trip, timeZone, upcoming }: { trip: OwnCarpool; timeZone: string; upcoming: boolean }) {
  const departs = new Date(trip.departsAt)
  const when = `${longDate(departs, timeZone)} a las ${shortTime(departs, timeZone)}`
  const cancelled = trip.status === 'cancelled'
  return (
    <Card as="article" padding="md" elevation="row" className="flex flex-col gap-3">
      <h3 className="font-semibold">
        {trip.origin}
        <span aria-hidden="true"> → </span>
        <span className="sr-only"> a </span>
        {trip.destination}
      </h3>
      <p className="text-sm text-muted">{capitalize(when)}</p>
      {cancelled ? <p className="text-sm font-semibold">Cancelado</p> : null}
      {!cancelled && upcoming ? (
        <RideControls
          rideId={trip.id}
          availableSeats={trip.availableSeats}
          totalSeats={trip.totalSeats}
          summary={`a ${trip.destination} del ${when}`}
          updateSeats={updateCarpoolSeats}
          cancel={cancelCarpool}
          cancelHint="Deja de aparecer en Viajes. Si alguien ya se sumó, avisale por WhatsApp."
        />
      ) : !cancelled ? (
        <p className="text-sm text-muted">Ya salió · {seatsText(trip.availableSeats)}</p>
      ) : null}
    </Card>
  )
}
