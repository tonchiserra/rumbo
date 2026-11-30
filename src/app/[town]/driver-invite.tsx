import Image from 'next/image'
import { NAV_FORWARD } from '@/components/page-transition'
import { ButtonLink } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { APP_NAME } from '@/lib/config/app'
import driverSeat from '@/assets/photos/driver-seat.jpg'

/**
 * The invitation for drivers at the end of the home page: a photo, what they get, and the two ways
 * in (a new account, or signing in). Soft, not primary: the one orange button of the page is the
 * WhatsApp of the driver on duty.
 */
export function DriverInvite({ townName }: { townName: string }) {
  return (
    <Card as="section" aria-labelledby="driver-invite-title" padding="none" className="overflow-hidden @xl:flex">
      <div className="relative aspect-[16/9] @xl:aspect-auto @xl:w-2/5 @xl:shrink-0">
        <Image src={driverSeat} alt="" fill sizes="(min-width: 48rem) 20rem, 100vw" placeholder="blur" className="object-cover" />
      </div>
      <div className="flex flex-col gap-3 p-5">
        <h2 id="driver-invite-title" className="text-xl font-semibold">
          ¿Manejás un remis en {townName}?
        </h2>
        <p className="text-sm text-muted">
          Sumate a {APP_NAME}: tu perfil con tus tarifas, avisá cuándo estás disponible y publicá tus viajes compartidos.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <ButtonLink href="/crear-cuenta" transitionTypes={NAV_FORWARD} variant="soft" size="sm" iconEnd="arrowRight">
            Sumarme
          </ButtonLink>
          <ButtonLink href="/ingresar" transitionTypes={NAV_FORWARD} variant="ghost" size="sm" icon="logIn">
            Ya tengo cuenta
          </ButtonLink>
        </div>
      </div>
    </Card>
  )
}
