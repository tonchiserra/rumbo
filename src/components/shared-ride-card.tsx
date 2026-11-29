import Link from 'next/link'
import { SelectorReserva } from '@/componentes/selector-reserva'
import { HACIA_ADELANTE } from '@/componentes/transicion-pagina'
import type { ViajePublico } from '@/lib/datos/tipos'
import { capitalizar, fechaLarga, formatearPrecio, horaCorta } from '@/lib/dominio/formato'
import { textoLugares } from '@/lib/dominio/viajes'

export function TarjetaViaje({
  viaje,
  localidad,
  zonaHoraria,
  mostrarFecha = false,
}: {
  viaje: ViajePublico
  localidad: string
  zonaHoraria: string
  /** En el inicio no hay encabezado por día: la fecha va en la tarjeta. */
  mostrarFecha?: boolean
}) {
  const sale = new Date(viaje.saleAt)
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-black/10 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          {viaje.origen}
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> a </span>
          {viaje.destino}
        </h3>
        <p className="shrink-0 text-lg font-semibold">{horaCorta(sale, zonaHoraria)}</p>
      </div>
      {mostrarFecha ? <p className="text-sm">{capitalizar(fechaLarga(sale, zonaHoraria))}</p> : null}
      <p className="text-sm">
        {formatearPrecio(viaje.precioPorPersona)} por persona · {textoLugares(viaje.lugaresLibres)}
      </p>
      {viaje.puntoEncuentro ? <p className="text-sm opacity-80">Sale de {viaje.puntoEncuentro}</p> : null}
      {viaje.notas ? <p className="text-sm opacity-80">{viaje.notas}</p> : null}
      <p className="text-sm">
        Conductor:{' '}
        <Link href={`/${localidad}/conductores/${viaje.conductor.slug}`} transitionTypes={HACIA_ADELANTE} className="underline">
          {viaje.conductor.nombre}
        </Link>
      </p>
      <SelectorReserva
        nombreConductor={viaje.conductor.nombre}
        telefono={viaje.conductor.telefono}
        whatsapp={viaje.conductor.whatsapp}
        destino={viaje.destino}
        saleAt={viaje.saleAt}
        lugaresLibres={viaje.lugaresLibres}
        zonaHoraria={zonaHoraria}
      />
    </article>
  )
}
