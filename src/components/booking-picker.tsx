'use client'

import { useId, useState } from 'react'
import { callLink, rideBookingMessage, whatsAppLink, whatsAppNumber } from '@/lib/domain/contact'
import { seatOptions } from '@/lib/domain/shared-rides'

/** Pick how many seats and book over WhatsApp with a prefilled message (spec 8.4 and 8.6). */
export function BookingPicker({
  driverName,
  phone,
  whatsapp,
  destination,
  departsAt,
  availableSeats,
  timeZone,
}: {
  driverName: string
  phone: string
  whatsapp: string | null
  destination: string
  departsAt: string
  availableSeats: number
  timeZone: string
}) {
  const id = useId()
  const [seats, setSeats] = useState(1)
  const options = seatOptions(availableSeats)

  if (options.length === 0) return <p className="font-medium">Completo</p>

  const number = whatsAppNumber({ phone, whatsapp })
  if (!number) {
    return (
      <a href={callLink(phone)} className="flex h-11 items-center justify-center rounded-lg bg-accent px-4 font-medium text-white">
        Llamar para reservar<span className="sr-only"> con {driverName}</span>
      </a>
    )
  }

  const message = rideBookingMessage({ driverName, destination, departsAt: new Date(departsAt), seats, timeZone })
  return (
    <div className="flex items-end gap-2">
      <label htmlFor={id} className="flex flex-col text-sm">
        Lugares
        <select
          id={id}
          value={seats}
          onChange={(event) => setSeats(Number(event.target.value))}
          className="mt-1 h-11 rounded-lg border border-black/15 px-3"
        >
          {options.map((count) => (
            <option key={count} value={count}>
              {count}
            </option>
          ))}
        </select>
      </label>
      <a
        href={whatsAppLink(number, message)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-11 flex-1 items-center justify-center rounded-lg bg-accent px-4 font-medium text-white"
      >
        Reservar por WhatsApp
      </a>
    </div>
  )
}
