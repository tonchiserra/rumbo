import { Suspense } from 'react'
import { Esqueleto } from '@/componentes/esqueleto'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'

export default function Inicio({ params }: PageProps<'/[localidad]'>) {
  return (
    <TransicionPagina>
      <Suspense fallback={<Esqueleto className="mt-4 h-8 w-56" />}>
        <ContenidoInicio params={params} />
      </Suspense>
    </TransicionPagina>
  )
}

async function ContenidoInicio({ params }: Pick<PageProps<'/[localidad]'>, 'params'>) {
  const { localidad: slug } = await params
  const localidad = await obtenerLocalidadOFallar(slug)
  return (
    <div className="flex flex-col gap-8 py-4">
      <h1 className="text-2xl font-semibold">Remises en {localidad.nombre}</h1>
    </div>
  )
}
