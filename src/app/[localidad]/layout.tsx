import Link from 'next/link'
import { Suspense } from 'react'
import { NavegacionLocalidad } from '@/componentes/navegacion-localidad'
import { LOCALIDAD_POR_DEFECTO, NOMBRE_APP } from '@/lib/config/app'
import { listarSlugsLocalidades, obtenerLocalidad } from '@/lib/datos/localidades'
import { esSlugValido } from '@/lib/dominio/slug'

export async function generateStaticParams() {
  const slugs = await listarSlugsLocalidades()
  // Con Cache Components no se puede devolver una lista vacía (error de build).
  return (slugs.length > 0 ? slugs : [LOCALIDAD_POR_DEFECTO]).map((localidad) => ({ localidad }))
}

type PropsParams = Pick<LayoutProps<'/[localidad]'>, 'params'>

export default function LayoutLocalidad({ children, params }: LayoutProps<'/[localidad]'>) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-fondo focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="flex h-14 items-center px-4">
        <Suspense fallback={<span className="font-semibold">{NOMBRE_APP}</span>}>
          <Marca params={params} />
        </Suspense>
      </header>
      <main id="contenido" className="flex-1 px-4 pb-28">
        {children}
      </main>
      <Suspense fallback={<div className="h-16" aria-hidden="true" />}>
        <Navegacion params={params} />
      </Suspense>
    </div>
  )
}

// El layout no llama a notFound(): si la localidad no existe, lo resuelve la página
// (y se muestra [localidad]/not-found.tsx dentro de este mismo layout).
async function Marca({ params }: PropsParams) {
  const { localidad: slug } = await params
  const localidad = esSlugValido(slug) ? await obtenerLocalidad(slug) : null
  if (!localidad) return <span className="font-semibold">{NOMBRE_APP}</span>
  return (
    <Link href={`/${localidad.slug}`} className="font-semibold">
      {NOMBRE_APP}
      <span className="font-normal opacity-70"> · {localidad.nombre}</span>
    </Link>
  )
}

async function Navegacion({ params }: PropsParams) {
  const { localidad: slug } = await params
  const localidad = esSlugValido(slug) ? await obtenerLocalidad(slug) : null
  return localidad ? <NavegacionLocalidad localidad={localidad.slug} /> : null
}
