import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { FiltroServicios } from '@/componentes/filtro-servicios'
import { TarjetaConductor } from '@/componentes/tarjeta-conductor'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { listarConductores } from '@/lib/datos/conductores'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { listarServicios } from '@/lib/datos/servicios'
import { filtrarPorServicio, servicioDesdeBusqueda, serviciosConConductores } from '@/lib/dominio/directorio'

export const metadata: Metadata = { title: 'Conductores' }

type Props = PageProps<'/[localidad]/conductores'>

export default function PaginaConductores({ params, searchParams }: Props) {
  return (
    <TransicionPagina>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Conductores</h1>
        <Suspense fallback={<Esqueleto className="h-72" />}>
          <Directorio params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </TransicionPagina>
  )
}

async function Directorio({ params, searchParams }: Pick<Props, 'params' | 'searchParams'>) {
  const [{ localidad: slug }, busqueda] = await Promise.all([params, searchParams])
  const localidad = await obtenerLocalidadOFallar(slug)
  const [conductores, servicios] = await Promise.all([listarConductores(localidad.id), listarServicios()])
  const ofrecidos = serviciosConConductores(servicios, conductores)
  const servicio = servicioDesdeBusqueda(busqueda.servicio, ofrecidos)
  const lista = filtrarPorServicio(conductores, servicio)

  return (
    <>
      {ofrecidos.length > 0 ? <FiltroServicios localidad={localidad.slug} servicios={ofrecidos} activo={servicio} /> : null}
      {lista.length === 0 ? (
        <EstadoVacio titulo="Todavía no hay conductores en el directorio" />
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((conductor) => (
            <li key={conductor.id}>
              <TarjetaConductor localidad={localidad.slug} conductor={conductor} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
