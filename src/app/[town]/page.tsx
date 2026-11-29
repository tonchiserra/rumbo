import { Suspense, ViewTransition } from 'react'
import { Esqueleto } from '@/componentes/esqueleto'
import { TransicionPagina } from '@/componentes/transicion-pagina'
import { obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { Disponibles } from './disponibles'
import { GuardiaAhora } from './guardia-ahora'
import { ProximosViajes } from './proximos-viajes'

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

      <section aria-labelledby="titulo-guardia" className="flex flex-col gap-3">
        <h2 id="titulo-guardia" className="text-lg font-semibold">
          De guardia ahora
        </h2>
        {/* La guardia depende de la hora: es un hueco dinámico. El esqueleto se va y el contenido aparece. */}
        <Suspense
          fallback={
            <ViewTransition exit="desaparecer">
              <Esqueleto className="h-44" />
            </ViewTransition>
          }
        >
          <ViewTransition enter="aparecer" default="none">
            <GuardiaAhora localidad={localidad} />
          </ViewTransition>
        </Suspense>
      </section>

      <Suspense fallback={<Esqueleto className="h-40" />}>
        <Disponibles localidad={localidad} />
      </Suspense>

      <Suspense fallback={<Esqueleto className="h-48" />}>
        <ProximosViajes localidad={localidad} />
      </Suspense>
    </div>
  )
}
