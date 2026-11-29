'use client'

import { useId, useState } from 'react'
import { linkLlamada, linkWhatsApp, mensajeReservaViaje, numeroWhatsApp } from '@/lib/dominio/contacto'
import { opcionesLugares } from '@/lib/dominio/viajes'

/** Elegir cuántos lugares y reservar por WhatsApp con el mensaje armado (spec 8.4 y 8.6). */
export function SelectorReserva({
  nombreConductor,
  telefono,
  whatsapp,
  destino,
  saleAt,
  lugaresLibres,
  zonaHoraria,
}: {
  nombreConductor: string
  telefono: string
  whatsapp: string | null
  destino: string
  saleAt: string
  lugaresLibres: number
  zonaHoraria: string
}) {
  const id = useId()
  const [lugares, setLugares] = useState(1)
  const opciones = opcionesLugares(lugaresLibres)

  if (opciones.length === 0) return <p className="font-medium">Completo</p>

  const numero = numeroWhatsApp({ telefono, whatsapp })
  if (!numero) {
    return (
      <a href={linkLlamada(telefono)} className="flex h-11 items-center justify-center rounded-lg bg-acento px-4 font-medium text-white">
        Llamar para reservar<span className="sr-only"> con {nombreConductor}</span>
      </a>
    )
  }

  const mensaje = mensajeReservaViaje({ nombreConductor, destino, saleAt: new Date(saleAt), lugares, zonaHoraria })
  return (
    <div className="flex items-end gap-2">
      <label htmlFor={id} className="flex flex-col text-sm">
        Lugares
        <select
          id={id}
          value={lugares}
          onChange={(evento) => setLugares(Number(evento.target.value))}
          className="mt-1 h-11 rounded-lg border border-black/15 px-3"
        >
          {opciones.map((cantidad) => (
            <option key={cantidad} value={cantidad}>
              {cantidad}
            </option>
          ))}
        </select>
      </label>
      <a
        href={linkWhatsApp(numero, mensaje)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-11 flex-1 items-center justify-center rounded-lg bg-acento px-4 font-medium text-white"
      >
        Reservar por WhatsApp
      </a>
    </div>
  )
}
