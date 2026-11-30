'use client'

import { useId, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { ButtonAnchor } from '@/components/ui/button'
import { APP_NAME } from '@/lib/config/app'
import { callLink, carpoolJoinMessage, rideBookingMessage, whatsAppLink, whatsAppNumber } from '@/lib/domain/contact'
import { seatOptions } from '@/lib/domain/shared-rides'

/**
 * Pick how many seats and book over WhatsApp with a prefilled message (spec 8.4 and 8.6).
 * `purpose="join"` is a private trip (carpool): the message asks to join and the button says "Sumarme".
 */
export function BookingPicker({
  driverName,
  phone,
  whatsapp,
  destination,
  departsAt,
  availableSeats,
  timeZone,
  purpose = 'book',
}: {
  driverName: string
  phone: string
  whatsapp: string | null
  destination: string
  departsAt: string
  availableSeats: number
  timeZone: string
  purpose?: 'book' | 'join'
}) {
  const id = useId()
  const [seats, setSeats] = useState(1)
  const options = seatOptions(availableSeats)

  if (options.length === 0) return <Badge>Completo</Badge>

  const number = whatsAppNumber({ phone, whatsapp })
  if (!number) {
    return (
      <ButtonAnchor href={callLink(phone)} icon="phone" fullWidth>
        Llamar para reservar<span className="sr-only"> con {driverName}</span>
      </ButtonAnchor>
    )
  }

  const message =
    purpose === 'join'
      ? carpoolJoinMessage({ contactName: driverName, destination, departsAt: new Date(departsAt), seats, timeZone, appName: APP_NAME })
      : rideBookingMessage({ driverName, destination, departsAt: new Date(departsAt), seats, timeZone })
  return (
    <div className="flex items-center gap-2">
      {/* The options say "1 lugar", "2 lugares": the label is for screen readers only. */}
      <label htmlFor={id} className="sr-only">
        Lugares
      </label>
      <select
        id={id}
        value={seats}
        onChange={(event) => setSeats(Number(event.target.value))}
        className="h-12 shrink-0 rounded-full bg-background px-4 text-base font-semibold text-foreground transition-[scale] duration-200 ease-snappy active:duration-100 motion-safe:active:scale-95"
      >
        {options.map((count) => (
          <option key={count} value={count}>
            {count === 1 ? '1 lugar' : `${count} lugares`}
          </option>
        ))}
      </select>
      <ButtonAnchor
        href={whatsAppLink(number, message)}
        target="_blank"
        rel="noopener noreferrer"
        icon="whatsapp"
        className="flex-1"
      >
        {/* The icon says WhatsApp; the full text would not fit next to the seats at 390 px. */}
        {purpose === 'join' ? 'Sumarme' : 'Reservar'}
        <span className="sr-only"> por WhatsApp</span>
      </ButtonAnchor>
    </div>
  )
}
