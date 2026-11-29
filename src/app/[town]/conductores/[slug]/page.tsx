import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { AvatarConductor } from '@/componentes/avatar-conductor'
import { BotonesContacto } from '@/componentes/botones-contacto'
import { EstadoVacio } from '@/componentes/estado-vacio'
import { Esqueleto } from '@/componentes/esqueleto'
import { ListaTarifas } from '@/componentes/lista-tarifas'
import { ProximasGuardias } from '@/componentes/proximas-guardias'
import { HACIA_ATRAS, TransicionPagina } from '@/componentes/transicion-pagina'
import { NOMBRE_APP } from '@/lib/config/app'
import { listarConductores, obtenerConductor } from '@/lib/datos/conductores'
import { obtenerTurnos } from '@/lib/datos/guardias'
import { obtenerLocalidad, obtenerLocalidadOFallar } from '@/lib/datos/localidades'
import { obtenerTarifas } from '@/lib/datos/tarifas'
import { mensajeContacto } from '@/lib/dominio/contacto'
import { textoVehiculo } from '@/lib/dominio/formato'
import { proximasGuardias } from '@/lib/dominio/guardias'
import { esSlugValido } from '@/lib/dominio/slug'
import { resolverTarifas } from '@/lib/dominio/tarifas'
import { aFechaIso, partesLocales, sumarDias } from '@/lib/dominio/zona-horaria'
import { horaDeReferencia } from '@/lib/tiempo'

// Título fijo: generateMetadata con params volvería dinámica una página que hoy es estática.
export const metadata: Metadata = { title: 'Conductor' }

/** "_" no es un slug válido: si no hay conductores, el único parámetro prerenderizado responde 404. */
const SIN_CONDUCTORES = '_'

export async function generateStaticParams({ params }: { params: { localidad: string } }) {
  const localidad = await obtenerLocalidad(params.localidad)
  const conductores = localidad ? await listarConductores(localidad.id) : []
  // Con Cache Components no se puede devolver una lista vacía (error de build).
  return conductores.length > 0 ? conductores.map((conductor) => ({ slug: conductor.slug })) : [{ slug: SIN_CONDUCTORES }]
}

type Props = PageProps<'/[localidad]/conductores/[slug]'>

export default function PaginaConductor({ params }: Props) {
  return (
    <TransicionPagina>
      <Suspense fallback={<Esqueleto className="mt-4 h-96" />}>
        <Perfil params={params} />
      </Suspense>
    </TransicionPagina>
  )
}

async function Perfil({ params }: Pick<Props, 'params'>) {
  const { localidad: slugLocalidad, slug } = await params
  const localidad = await obtenerLocalidadOFallar(slugLocalidad)
  const conductor = esSlugValido(slug) ? await obtenerConductor(localidad.id, slug) : null
  if (!conductor) notFound()

  const referencia = await horaDeReferencia()
  const { zonaHoraria } = localidad.config
  // Desde ayer (una noche de ayer puede seguir en curso) y 62 días como máximo (límite de turnos_publicos).
  const desde = sumarDias(aFechaIso(partesLocales(new Date(referencia), zonaHoraria)), -1)
  const [{ destinos, tarifas }, turnos] = await Promise.all([
    obtenerTarifas(localidad.id),
    obtenerTurnos({ id: localidad.id, slug: localidad.slug }, desde, sumarDias(desde, 62)),
  ])

  const filasTarifas = resolverTarifas(
    destinos.map((destino) => destino.id),
    tarifas.filter((tarifa) => tarifa.conductorId === conductor.id),
    tarifas.filter((tarifa) => tarifa.conductorId === null),
  )
  const guardias = proximasGuardias(turnos, conductor.id, new Date(referencia), localidad.config, 8)
  const vehiculo = textoVehiculo(conductor.vehiculo)

  return (
    <article className="flex flex-col gap-6 py-4">
      <Link href={`/${localidad.slug}/conductores`} transitionTypes={HACIA_ATRAS} className="text-sm underline">
        <span aria-hidden="true">← </span>Volver a conductores
      </Link>

      <header className="flex items-center gap-4">
        <AvatarConductor nombre={conductor.nombre} fotoPath={conductor.fotoPath} tamano="grande" idTransicion={conductor.id} />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{conductor.nombre}</h1>
          {vehiculo ? <p className="opacity-80">{vehiculo}</p> : null}
        </div>
      </header>

      <BotonesContacto
        nombre={conductor.nombre}
        telefono={conductor.telefono}
        whatsapp={conductor.whatsapp}
        mensaje={mensajeContacto({ nombreConductor: conductor.nombre, nombreApp: NOMBRE_APP })}
      />

      {conductor.bio ? <p>{conductor.bio}</p> : null}

      {conductor.servicios.length > 0 ? (
        <section aria-labelledby="titulo-servicios" className="flex flex-col gap-2">
          <h2 id="titulo-servicios" className="text-lg font-semibold">
            Servicios
          </h2>
          <ul className="flex flex-wrap gap-2">
            {conductor.servicios.map((servicio) => (
              <li key={servicio.slug} className="rounded-full bg-black/5 px-3 py-1 text-sm">
                {servicio.nombre}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="titulo-tarifas" className="flex flex-col gap-2">
        <h2 id="titulo-tarifas" className="text-lg font-semibold">
          Tarifas
        </h2>
        {destinos.length === 0 ? (
          <EstadoVacio titulo="Todavía no hay tarifas cargadas" />
        ) : (
          <ListaTarifas destinos={destinos} filas={filasTarifas} referencia={referencia} marcarReferencia />
        )}
      </section>

      <section aria-labelledby="titulo-guardias" className="flex flex-col gap-2">
        <h2 id="titulo-guardias" className="text-lg font-semibold">
          Próximas guardias
        </h2>
        <ProximasGuardias guardias={guardias} zonaHoraria={zonaHoraria} />
      </section>
    </article>
  )
}
