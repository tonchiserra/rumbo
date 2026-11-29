import Link from 'next/link'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { TarjetaViaje } from '@/componentes/tarjeta-viaje'
import type { Localidad } from '@/lib/datos/tipos'
import { listarViajes } from '@/lib/datos/viajes'
import { viajesVigentes } from '@/lib/dominio/viajes'
import { ahoraEnServidor } from '@/lib/tiempo'

const CANTIDAD = 3

/** Va dentro de <Suspense>: filtra con la hora del request. */
export async function ProximosViajes({ localidad }: { localidad: Localidad }) {
  const [viajes, ahora] = await Promise.all([listarViajes(localidad.id), ahoraEnServidor()])
  const proximos = viajesVigentes(viajes, ahora).slice(0, CANTIDAD)
  return (
    <section aria-labelledby="titulo-viajes" className="flex flex-col gap-3">
      <h2 id="titulo-viajes" className="text-lg font-semibold">
        Próximos viajes compartidos
      </h2>
      {proximos.length === 0 ? (
        <EstadoVacio titulo="No hay viajes compartidos publicados" />
      ) : (
        <ul className="flex flex-col gap-3">
          {proximos.map((viaje) => (
            <li key={viaje.id}>
              <TarjetaViaje viaje={viaje} localidad={localidad.slug} zonaHoraria={localidad.config.zonaHoraria} mostrarFecha />
            </li>
          ))}
        </ul>
      )}
      <Link href={`/${localidad.slug}/viajes`} className="text-sm underline">
        Ver todos los viajes
      </Link>
    </section>
  )
}
