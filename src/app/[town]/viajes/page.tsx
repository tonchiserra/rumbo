import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { TarjetaViaje } from '@/componentes/tarjeta-viaje'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { listarViajes } from '@/lib/datos/viajes'
import { capitalizar, fechaLarga } from '@/lib/dominio/formato'
import { agruparPorDia, viajesVigentes } from '@/lib/dominio/viajes'
import { instanteDesdeLocal } from '@/lib/dominio/zona-horaria'
import { ahoraEnServidor } from '@/lib/tiempo'

export const metadata: Metadata = { title: 'Viajes compartidos' }

type Props = PageProps<'/[localidad]/viajes'>

export default function PaginaViajes({ params }: Props) {
  return (
    <TransicionPagina>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Viajes compartidos</h1>
        <p className="text-sm opacity-80">Viajes con lugares para compartir. Reservás por WhatsApp con el conductor.</p>
        <Suspense fallback={<Esqueleto className="h-72" />}>
          <Viajes params={params} />
        </Suspense>
      </div>
    </TransicionPagina>
  )
}

async function Viajes({ params }: Pick<Props, 'params'>) {
  const { localidad: slug } = await params
  const localidad = await obtenerLocalidadOFallar(slug)
  // El caché puede tener viajes que ya salieron: se filtra con la hora del request.
  const [viajes, ahora] = await Promise.all([listarViajes(localidad.id), ahoraEnServidor()])
  const vigentes = viajesVigentes(viajes, ahora)
  const zona = localidad.config.zonaHoraria

  if (vigentes.length === 0) {
    return (
      <EstadoVacio titulo="No hay viajes compartidos publicados">Cuando un conductor publique uno, va a aparecer acá.</EstadoVacio>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {agruparPorDia(vigentes, zona).map(({ fecha, viajes: delDia }) => (
        <section key={fecha} aria-labelledby={`dia-${fecha}`} className="flex flex-col gap-3">
          <h2 id={`dia-${fecha}`} className="text-lg font-semibold">
            {capitalizar(fechaLarga(instanteDesdeLocal(fecha, 12 * 60, zona), zona))}
          </h2>
          <ul className="flex flex-col gap-3">
            {delDia.map((viaje) => (
              <li key={viaje.id}>
                <TarjetaViaje viaje={viaje} localidad={localidad.slug} zonaHoraria={zona} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
