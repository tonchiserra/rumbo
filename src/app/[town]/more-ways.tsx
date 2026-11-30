import type { StaticImageData } from 'next/image'
import { NAV_FORWARD, NAV_LATERAL } from '@/components/page-transition'
import { MediaCardLink } from '@/components/ui/media-card'
import { Section } from '@/components/ui/section'
import busWindow from '@/assets/photos/bus-window.jpg'
import countryRoad from '@/assets/photos/country-road.jpg'
import sharedCar from '@/assets/photos/shared-car.jpg'

type Way = { segment: string; title: string; description: string; image: StaticImageData; forward?: boolean }

const WAYS: Way[] = [
  {
    segment: 'viajes',
    title: 'Viajes compartidos',
    description: 'Dividí el viaje a la ciudad con otros pasajeros.',
    image: countryRoad,
  },
  {
    segment: 'colectivos',
    title: 'Colectivos',
    description: 'Horarios de ida y vuelta, para hoy y toda la semana.',
    image: busWindow,
  },
  {
    segment: 'viajes/publicar',
    title: '¿Vas en auto?',
    description: 'Publicá tu viaje, sumá pasajeros y compartí los gastos.',
    image: sharedCar,
    forward: true,
  },
]

/**
 * The other ways to get around, with a photo each ("More ways to use…" of ride apps). On a phone a
 * row that scrolls sideways and snaps, with the next card peeking; with room, a grid of three.
 * The scroller clips on both axes, so it pads its bottom (and pulls the next section back up) to
 * leave room for the cards' shadow.
 */
export function MoreWays({ town }: { town: string }) {
  return (
    <Section id="more-ways" title="Más formas de moverte">
      <ul className="-mx-5 -mb-6 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-8 @3xl:mx-0 @3xl:mb-0 @3xl:grid @3xl:grid-cols-3 @3xl:overflow-visible @3xl:px-0 @3xl:pb-0">
        {WAYS.map((way) => (
          <li key={way.segment} className="w-64 shrink-0 snap-start @3xl:w-auto">
            <MediaCardLink
              href={`/${town}/${way.segment}`}
              transitionTypes={way.forward ? NAV_FORWARD : NAV_LATERAL}
              image={way.image}
              sizes="(min-width: 64rem) 20rem, 16rem"
              title={way.title}
              description={way.description}
            />
          </li>
        ))}
      </ul>
    </Section>
  )
}
