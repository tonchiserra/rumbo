import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { ListaTarifas } from '@/componentes/lista-tarifas'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { obtenerTarifas } from '@/lib/datos/tarifas'
import { resolverTarifas } from '@/lib/dominio/tarifas'
import { horaDeReferencia } from '@/lib/tiempo'

export const metadata: Metadata = { title: 'Tarifas' }

type Props = PageProps<'/[localidad]/tarifas'>

export default function PaginaTarifas({ params }: Props) {
  return (
    <TransicionPagina>
      <div className="flex flex-col gap-4 py-4">
        <h1 className="text-2xl font-semibold">Tarifas de referencia</h1>
        <p className="text-sm opacity-80">
          Precios base de la localidad. Cada conductor puede tener su propio precio: lo ves en su perfil.
        </p>
        <Suspense fallback={<Esqueleto className="h-56" />}>
          <Tarifas params={params} />
        </Suspense>
      </div>
    </TransicionPagina>
  )
}

async function Tarifas({ params }: Pick<Props, 'params'>) {
  const { localidad: slug } = await params
  const localidad = await obtenerLocalidadOFallar(slug)
  const [{ destinos, tarifas }, referencia] = await Promise.all([obtenerTarifas(localidad.id), horaDeReferencia()])
  const base = tarifas.filter((tarifa) => tarifa.conductorId === null)

  if (destinos.length === 0 || base.length === 0) return <EstadoVacio titulo="Todavía no hay tarifas cargadas" />

  const filas = resolverTarifas(
    destinos.map((destino) => destino.id),
    [],
    base,
  )
  return <ListaTarifas destinos={destinos} filas={filas} referencia={referencia} marcarReferencia={false} />
}
